import {
  createAccessorEntity,
  createClassEntity,
  createConstructorEntity,
  createEnumEntity,
  createEnumMemberEntity,
  createExportAssignmentEntity,
  createFunctionEntity,
  createInterfaceEntity,
  createMethodEntity,
  createModuleEntity,
  createNamespaceEntity,
  createNamespaceEntityFromNamespaceExport,
  createParameterEntity,
  createPropertyEntity,
  createSourceFileEntity,
  createTypeAliasEntity,
  createTypeParameterEntity,
  createVariableEntity
} from "unwritten:interpreter:ast/entities/index";
import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import {
  isGetterDeclaration,
  isModuleDeclaration,
  isParameterDeclaration,
  isSetterDeclaration,
  isSourceFileDeclaration
} from "unwritten:interpreter:typeguards/declarations";
import {
  isClassSymbol,
  isConstructorSymbol,
  isEnumMemberSymbol,
  isEnumSymbol,
  isExportAssignmentSymbol,
  isFunctionSymbol,
  isGetterSymbol,
  isInterfaceSymbol,
  isMethodSymbol,
  isModuleSymbol,
  isNamespaceExportSymbol,
  isNamespaceSymbol,
  isPropertySymbol,
  isSetterSymbol,
  isTypeAliasSymbol,
  isTypeParameterSymbol,
  isUnknownSymbol,
  isVariableSymbol
} from "unwritten:interpreter:typeguards/symbols";
import { drainBuildQueue, enqueueBuild } from "unwritten:interpreter:utils/queue";
import { getPositionBySymbol } from "unwritten:interpreter/ast/shared/position";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { isLibrarySymbol, isSymbolUnresolved, resolveSymbolInCaseOfImport } from "unwritten:interpreter/utils/ts";
import { assert } from "unwritten:utils:general";
import { isSymbolExcluded } from "unwritten:utils/exclude";

import type { Symbol } from "typescript";

import type {
  ExportableEntityKinds,
  ExportRecord,
  StoredEntity,
  StoredEntityKind
} from "unwritten:interpreter:type-definitions/entities";
import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function interpret(ctx: InterpreterContext, sourceFileSymbols: Symbol[]): Model {

  const { logger } = ctx.dependencies;

  const sourceFiles = sourceFileSymbols.map(sourceFileSymbol => {

    assert(classifySymbol(ctx, sourceFileSymbol) === EntityKind.SourceFile, "Source file symbol is not a source file symbol");

    const position = getPositionBySymbol(ctx, sourceFileSymbol);

    if(logger && position){
      logger.debug(`Interpreter: interpreting source file ${logger.filePath(position.file)}`);
    }

    return ensureEntity(ctx, sourceFileSymbol);

  });

  drainBuildQueue(ctx);

  ctx.model.sourceFiles = sourceFiles;

  return ctx.model;

}


export function classifySymbol(ctx: InterpreterContext, symbol: Symbol): StoredEntityKind | undefined {

  const declarations = symbol.getDeclarations() ?? [];

  if(declarations.some(declaration => isSourceFileDeclaration(ctx, declaration))){
    return EntityKind.SourceFile;
  }

  // TypeScript resolves every broken import to the same placeholder, which is flagged as a property.
  if(isUnknownSymbol(ctx, symbol)){
    return undefined;
  }

  // `export * as name from "./module"` has a declaration of its own, even if the module can not be resolved.
  if(isNamespaceExportSymbol(ctx, symbol) && isUnknownSymbol(ctx, ctx.checker.getAliasedSymbol(symbol))){
    return undefined;
  }

  // Mapped types create their members without declarations. Every other symbol needs one to be interpreted.
  if(isSymbolUnresolved(ctx, symbol)){
    return isPropertySymbol(ctx, symbol) ? EntityKind.Property : undefined;
  }

  if(isVariableSymbol(ctx, symbol)){
    return declarations.some(declaration => isParameterDeclaration(ctx, declaration))
      ? EntityKind.Parameter
      : EntityKind.Variable;
  } else if(isFunctionSymbol(ctx, symbol)){
    return EntityKind.Function;
  } else if(isClassSymbol(ctx, symbol)){
    return EntityKind.Class;
  } else if(isInterfaceSymbol(ctx, symbol)){
    return EntityKind.Interface;
  } else if(isTypeAliasSymbol(ctx, symbol)){
    return EntityKind.TypeAlias;
  } else if(isEnumSymbol(ctx, symbol)){
    return EntityKind.Enum;
  } else if(isModuleSymbol(ctx, symbol) && isDeclaredAsModule(ctx, symbol)){
    return EntityKind.Module;
  } else if(isNamespaceSymbol(ctx, symbol) || isNamespaceExportSymbol(ctx, symbol)){
    return EntityKind.Namespace;
  } else if(isExportAssignmentSymbol(ctx, symbol)){
    return EntityKind.ExportAssignment;
  } else if(isTypeParameterSymbol(ctx, symbol)){
    return EntityKind.TypeParameter;
  } else if(isEnumMemberSymbol(ctx, symbol)){
    return EntityKind.EnumMember;
  } else if(isMethodSymbol(ctx, symbol)){
    return EntityKind.Method;
  } else if(isGetterSymbol(ctx, symbol) || isSetterSymbol(ctx, symbol)){
    // Auto-accessors (`accessor property`) carry accessor flags but are declared as properties.
    return declarations.some(declaration => isGetterDeclaration(ctx, declaration) || isSetterDeclaration(ctx, declaration))
      ? EntityKind.Accessor
      : EntityKind.Property;
  } else if(isPropertySymbol(ctx, symbol)){
    return EntityKind.Property;
  } else if(isConstructorSymbol(ctx, symbol)){
    return EntityKind.Constructor;
  }

}


export function isExportableKind(kind: StoredEntityKind): kind is ExportableEntityKinds {
  return kind === EntityKind.Class ||
    kind === EntityKind.Enum ||
    kind === EntityKind.ExportAssignment ||
    kind === EntityKind.Function ||
    kind === EntityKind.Interface ||
    kind === EntityKind.Module ||
    kind === EntityKind.Namespace ||
    kind === EntityKind.TypeAlias ||
    kind === EntityKind.Variable;
}


export function ensureEntity(ctx: InterpreterContext, symbol: Symbol): SymbolId {

  const kind = classifySymbol(ctx, symbol);

  assert(kind, `Symbol ${formatSymbol(ctx, symbol)} can not be interpreted`);

  const symbolId = getSymbolId(ctx, symbol);

  if(symbolId in ctx.model.entities || ctx.pending.entities.has(symbolId)){
    return symbolId;
  }

  ctx.pending.entities.add(symbolId);

  enqueueBuild(ctx, ctx => {
    ctx.model.entities[symbolId] = buildEntity(ctx, symbol, kind);
    ctx.pending.entities.delete(symbolId);
  });

  return symbolId;

}


export function resolveTarget(ctx: InterpreterContext, symbol: Symbol): SymbolId | undefined {

  const resolvedSymbol = resolveSymbolInCaseOfImport(ctx, symbol);

  if(
    isSymbolExcluded(ctx, resolvedSymbol) ||
    isLibrarySymbol(ctx, resolvedSymbol) ||
    classifySymbol(ctx, resolvedSymbol) === undefined
  ){
    return;
  }

  return ensureEntity(ctx, resolvedSymbol);

}


export function getMemberIds(ctx: InterpreterContext, symbols: readonly Symbol[]): SymbolId[] {
  return getEntityIds(ctx, symbols.filter(symbol => !isSymbolExcluded(ctx, symbol)));
}


// Parameters and type parameters are part of a signature, so a name excluded elsewhere in the file must not remove them.
export function getEntityIds(ctx: InterpreterContext, symbols: readonly Symbol[]): SymbolId[] {
  return symbols
    .filter(symbol => classifySymbol(ctx, symbol) !== undefined)
    .map(symbol => ensureEntity(ctx, symbol));
}


export function getExportRecords(ctx: InterpreterContext, moduleSymbol: Symbol): ExportRecord[] {

  const { logger } = ctx.dependencies;

  return ctx.checker.getExportsOfModule(moduleSymbol).flatMap(exportSymbol => {

    const name = getNameBySymbol(ctx, exportSymbol);
    const resolvedSymbol = resolveSymbolInCaseOfImport(ctx, exportSymbol);

    if(isSymbolExcluded(ctx, resolvedSymbol)){
      return [];
    }

    const kind = classifySymbol(ctx, resolvedSymbol);

    if(kind === undefined){
      logger?.warn(`Interpreter: the export ${formatSymbol(ctx, exportSymbol)} can not be interpreted and is skipped`);
      return [];
    }

    if(kind !== EntityKind.SourceFile && !isExportableKind(kind)){
      return [];
    }

    return [{ id: ensureEntity(ctx, resolvedSymbol), name }];

  });

}


function buildEntity(ctx: InterpreterContext, symbol: Symbol, kind: StoredEntityKind): StoredEntity {
  switch (kind){
    case EntityKind.Accessor:
      return createAccessorEntity(ctx, symbol);
    case EntityKind.Class:
      return createClassEntity(ctx, symbol);
    case EntityKind.Constructor:
      return createConstructorEntity(ctx, symbol);
    case EntityKind.Enum:
      return createEnumEntity(ctx, symbol);
    case EntityKind.EnumMember:
      return createEnumMemberEntity(ctx, symbol);
    case EntityKind.ExportAssignment:
      return createExportAssignmentEntity(ctx, symbol);
    case EntityKind.Function:
      return createFunctionEntity(ctx, symbol);
    case EntityKind.Interface:
      return createInterfaceEntity(ctx, symbol);
    case EntityKind.Method:
      return createMethodEntity(ctx, symbol);
    case EntityKind.Module:
      return createModuleEntity(ctx, symbol);
    case EntityKind.Namespace:
      return isNamespaceExportSymbol(ctx, symbol)
        ? createNamespaceEntityFromNamespaceExport(ctx, symbol)
        : createNamespaceEntity(ctx, symbol);
    case EntityKind.Parameter:
      return createParameterEntity(ctx, symbol);
    case EntityKind.Property:
      return createPropertyEntity(ctx, symbol);
    case EntityKind.SourceFile:
      return createSourceFileEntity(ctx, symbol);
    case EntityKind.TypeAlias:
      return createTypeAliasEntity(ctx, symbol);
    case EntityKind.TypeParameter:
      return createTypeParameterEntity(ctx, symbol);
    case EntityKind.Variable:
      return createVariableEntity(ctx, symbol);
  }
}


// `module Name {}` and `declare module "name" {}` declare modules. `namespace Name {}` declares a namespace.
function isDeclaredAsModule(ctx: InterpreterContext, symbol: Symbol): boolean {
  const { ts } = ctx.dependencies;
  const declaration = symbol.getDeclarations()?.find(declaration => isModuleDeclaration(ctx, declaration));
  const namespaceFlags = ts.NodeFlags.Namespace | ts.NodeFlags.NestedNamespace | ts.NodeFlags.GlobalAugmentation;
  return declaration !== undefined && (declaration.flags & namespaceFlags) === 0;
}


function formatSymbol(ctx: InterpreterContext, symbol: Symbol): string {
  const name = getNameBySymbol(ctx, symbol);
  const position = getPositionBySymbol(ctx, symbol);
  return position
    ? `"${name}" at ${position.file}:${position.line}:${position.column}`
    : `"${name}"`;
}
