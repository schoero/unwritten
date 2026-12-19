import { getDeclarationId, getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getNameByDeclaration, getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { isEnumDeclaration, isEnumMemberDeclaration } from "unwritten:interpreter:typeguards/declarations";
import { getJSDocProperties } from "unwritten:interpreter/ast/jsdoc";
import { getMemberIds } from "unwritten:interpreter/ast/symbol";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { getSymbolByDeclaration } from "unwritten:interpreter/utils/ts";
import { assert } from "unwritten:utils:general";

import { getTypeByDeclaration } from "../type";

import type { EnumDeclaration, Symbol } from "typescript";

import type {
  EnumDeclarationEntity,
  EnumEntity,
  EnumMemberEntity,
  MergedEnumEntity
} from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createEnumEntity(ctx: InterpreterContext, symbol: Symbol): EnumEntity | MergedEnumEntity {

  const declarations = symbol.getDeclarations()?.flatMap(declaration => isEnumDeclaration(ctx, declaration) ? declaration : []);

  assert(declarations && declarations.length > 0, "Enum declarations not found");

  const symbolId = getSymbolId(ctx, symbol);
  const name = getNameBySymbol(ctx, symbol);
  const fromDeclarations = declarations.map(declaration => parseEnumDeclaration(ctx, declaration));
  const kind = EntityKind.Enum;
  const members = fromDeclarations.flatMap(declaration => declaration.members);

  if(fromDeclarations.length === 1){
    return {
      ...fromDeclarations[0],
      kind,
      members,
      name,
      symbolId
    } satisfies EnumEntity;
  }

  return {
    declarations: fromDeclarations,
    kind,
    members,
    name,
    symbolId
  } satisfies MergedEnumEntity;

}

export function createEnumMemberEntity(ctx: InterpreterContext, symbol: Symbol): EnumMemberEntity {

  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];

  assert(declaration && isEnumMemberDeclaration(ctx, declaration), "Enum member declaration not found");

  const declarationId = getDeclarationId(ctx, declaration);
  const symbolId = getSymbolId(ctx, symbol);
  const name = getNameByDeclaration(ctx, declaration);
  const position = getPositionByDeclaration(ctx, declaration);
  const type = getTypeByDeclaration(ctx, declaration);
  const jsdocProperties = getJSDocProperties(ctx, declaration);
  const kind = EntityKind.EnumMember;

  assert(name, "Member name not found");

  return {
    ...jsdocProperties,
    declarationId,
    kind,
    name,
    position,
    symbolId,
    type
  };

}


function parseEnumDeclaration(ctx: InterpreterContext, declaration: EnumDeclaration): EnumDeclarationEntity {

  const jsdocProperties = getJSDocProperties(ctx, declaration);
  const declarationId = getDeclarationId(ctx, declaration);
  const position = getPositionByDeclaration(ctx, declaration);

  const memberSymbols = declaration.members.flatMap(member => getSymbolByDeclaration(ctx, member) ?? []);
  const members = getMemberIds(ctx, memberSymbols);

  return {
    ...jsdocProperties,
    declarationId,
    members,
    position
  };

}
