import { getDeclarationId, getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { isTypeParameterDeclaration } from "unwritten:interpreter:typeguards/declarations";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { classifySymbol, getEntityIds } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { assert } from "unwritten:utils:general";

import { getTypeByTypeNode } from "../type";

import type { Symbol, TypeParameter, TypeParameterDeclaration } from "typescript";

import type { TypeParameterEntity } from "unwritten:interpreter:type-definitions/entities";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createTypeParameterEntity(ctx: InterpreterContext, symbol: Symbol): TypeParameterEntity {

  const declaration = symbol.valueDeclaration ?? symbol.getDeclarations()?.[0];

  assert(declaration && isTypeParameterDeclaration(ctx, declaration), "Type parameter declaration not found");

  const symbolId = getSymbolId(ctx, symbol);
  const declarationId = getDeclarationId(ctx, declaration);
  const name = getNameBySymbol(ctx, symbol);
  const position = getPositionByDeclaration(ctx, declaration);
  const jsdocProperties = getJSDocProperties(ctx, declaration);
  const description = jsdocProperties.template?.[0]?.content;
  const initializer = declaration.default && getTypeByTypeNode(ctx, declaration.default);
  const constraint = declaration.constraint && getTypeByTypeNode(ctx, declaration.constraint);
  const kind = EntityKind.TypeParameter;

  return {
    constraint,
    declarationId,
    description,
    initializer,
    kind,
    name,
    position,
    symbolId
  };

}


export function getTypeParameterIdsByDeclarations(ctx: InterpreterContext, declarations: readonly TypeParameterDeclaration[] | undefined): SymbolId[] | undefined {
  return declarations && getTypeParameterIds(
    ctx,
    declarations.flatMap(declaration => ctx.checker.getSymbolAtLocation(declaration.name) ?? [])
  );
}


export function getTypeParameterIdsByTypes(ctx: InterpreterContext, typeParameters: readonly TypeParameter[] | undefined): SymbolId[] | undefined {
  return typeParameters && getTypeParameterIds(
    ctx,
    typeParameters.map(typeParameter => typeParameter.symbol)
  );
}


// TypeScript merges a type parameter and a parameter of the same name into one symbol. The model keeps one entity per symbol, which is the parameter.
function getTypeParameterIds(ctx: InterpreterContext, symbols: readonly Symbol[]): SymbolId[] {
  return getEntityIds(
    ctx,
    symbols.filter(symbol => classifySymbol(ctx, symbol) === EntityKind.TypeParameter)
  );
}
