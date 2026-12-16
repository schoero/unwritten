import { getTypeParameterIdsByDeclarations, isEventPropertySymbol } from "unwritten:interpreter:ast/entities/index";
import { getDeclarationId, getSymbolId, getTypeId } from "unwritten:interpreter:ast/shared/id";
import { getModifiersByDeclaration } from "unwritten:interpreter:ast/shared/modifiers";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { createExpressionType } from "unwritten:interpreter:ast/types/index";
import {
  isClassDeclaration,
  isConstructorDeclaration,
  isGetterDeclaration,
  isMethodDeclaration,
  isPropertyDeclaration,
  isSetterDeclaration
} from "unwritten:interpreter:typeguards/declarations";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { getMemberIds } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { getSymbolByDeclaration } from "unwritten:interpreter/utils/ts";
import { isExpressionType } from "unwritten:typeguards/types";
import { assert } from "unwritten:utils:general";

import type { ClassElement, ClassLikeDeclaration, HeritageClause, NodeArray, Symbol } from "typescript";

import type { ClassEntity } from "unwritten:interpreter:type-definitions/entities";
import type { ExpressionType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createClassEntity(ctx: InterpreterContext, symbol: Symbol): ClassEntity {

  const declaration = symbol.valueDeclaration ?? symbol.getDeclarations()?.[0];

  assert(declaration && isClassDeclaration(ctx, declaration), "Class declaration is not found");

  const type = ctx.checker.getDeclaredTypeOfSymbol(symbol);

  const typeId = getTypeId(ctx, type);
  const symbolId = getSymbolId(ctx, symbol);
  const name = getNameBySymbol(ctx, symbol);

  const constructorSymbols = getMemberSymbols(ctx, declaration, member => isConstructorDeclaration(ctx, member));
  const accessorSymbols = getMemberSymbols(ctx, declaration, member => isGetterDeclaration(ctx, member) || isSetterDeclaration(ctx, member));
  const methodSymbols = getMemberSymbols(ctx, declaration, member => isMethodDeclaration(ctx, member));
  const propertySymbols = getMemberSymbols(ctx, declaration, member => isPropertyDeclaration(ctx, member));

  const ctor = getMemberIds(ctx, constructorSymbols)[0];
  const accessors = getMemberIds(ctx, accessorSymbols);
  const methods = getMemberIds(ctx, methodSymbols);
  const properties = getMemberIds(ctx, propertySymbols.filter(property => !isEventPropertySymbol(ctx, property)));
  const events = getMemberIds(ctx, propertySymbols.filter(property => isEventPropertySymbol(ctx, property)));

  const heritage = declaration.heritageClauses && parseHeritageClauses(ctx, declaration.heritageClauses);
  const typeParameters = getTypeParameterIdsByDeclarations(ctx, declaration.typeParameters);
  const position = getPositionByDeclaration(ctx, declaration);
  const jsdocProperties = getJSDocProperties(ctx, declaration);
  const modifiers = getModifiersByDeclaration(ctx, declaration);
  const declarationId = getDeclarationId(ctx, declaration);
  const kind = EntityKind.Class;

  return {
    ...jsdocProperties,
    accessors,
    ctor,
    declarationId,
    events,
    heritage,
    kind,
    methods,
    modifiers,
    name,
    position,
    properties,
    symbolId,
    typeId,
    typeParameters
  };

}


function getMemberSymbols(
  ctx: InterpreterContext,
  classLikeDeclaration: ClassLikeDeclaration,
  filter: (member: ClassElement) => boolean
): Symbol[] {

  const symbols = classLikeDeclaration.members
    .filter(filter)
    .flatMap(member => getSymbolByDeclaration(ctx, member) ?? []);

  return [...new Set(symbols)];

}


function parseHeritageClauses(ctx: InterpreterContext, heritageClauses: NodeArray<HeritageClause>): ExpressionType {
  return heritageClauses
    .flatMap(heritageClause => heritageClause.types.map(
      expression => createExpressionType(ctx, expression)
    ))
    .filter(isExpressionType)[0];
}
