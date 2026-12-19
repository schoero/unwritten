import { getDeclarationId, getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getInitializerByDeclaration } from "unwritten:interpreter:ast/shared/initializer";
import { getModifiersByDeclaration } from "unwritten:interpreter:ast/shared/modifiers";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { getMemberIds } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocTagNames } from "unwritten:interpreter/enums/jsdoc";

import { getTypeBySymbol } from "../type";

import type { Declaration, Symbol } from "typescript";

import type { PropertyEntity } from "unwritten:interpreter:type-definitions/entities";
import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createPropertyEntity(ctx: InterpreterContext, symbol: Symbol): PropertyEntity {

  const declaration = symbol.valueDeclaration ?? symbol.getDeclarations()?.[0];

  const symbolId = getSymbolId(ctx, symbol);
  const name = getNameBySymbol(ctx, symbol);

  const fromDeclaration = declaration && interpretPropertyDeclaration(ctx, declaration);
  const type = getTypeBySymbol(ctx, symbol, declaration);

  // Mapped types like `Partial` or `Required` change the symbol, but not the declaration.
  const optional = isSymbolOptional(ctx, symbol);
  const kind = EntityKind.Property;

  return {
    ...fromDeclaration,
    kind,
    name,
    optional,
    symbolId,
    type
  };

}


// Members of mapped types are always properties, but they keep the declaration of the original member, which can be a method, a getter or anything else.
function interpretPropertyDeclaration(ctx: InterpreterContext, declaration: Declaration) {

  const declarationId = getDeclarationId(ctx, declaration);
  const position = getPositionByDeclaration(ctx, declaration);
  const modifiers = getModifiersByDeclaration(ctx, declaration);
  const jsdocProperties = getJSDocProperties(ctx, declaration);
  const initializer = getInitializerByDeclaration(ctx, declaration);

  return {
    ...jsdocProperties,
    declarationId,
    initializer,
    modifiers,
    position
  };

}

function isSymbolOptional(ctx: InterpreterContext, symbol: Symbol): boolean {
  const { ts } = ctx.dependencies;
  return (symbol.getFlags() & ts.SymbolFlags.Optional) !== 0;
}


export function getPropertyAndEventIds(ctx: InterpreterContext, propertySymbols: readonly Symbol[]): { events: SymbolId[]; properties: SymbolId[]; } {
  const properties = getMemberIds(ctx, propertySymbols.filter(symbol => !isEventPropertySymbol(ctx, symbol)));
  const events = getMemberIds(ctx, propertySymbols.filter(symbol => isEventPropertySymbol(ctx, symbol)));
  return { events, properties };
}


export function isEventPropertySymbol(ctx: InterpreterContext, symbol: Symbol): boolean {
  const { ts } = ctx.dependencies;
  const declaration = symbol.valueDeclaration ?? symbol.getDeclarations()?.[0];
  return declaration !== undefined && ts.getJSDocTags(declaration).some(
    tag => tag.tagName.text === JSDocTagNames.EventProperty
  );
}
