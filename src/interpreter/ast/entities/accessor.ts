import { createGetterEntity, createSetterEntity } from "unwritten:interpreter:ast/entities/index";
import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { getNameBySymbol } from "unwritten:interpreter:ast/shared/name";
import { isGetterDeclaration, isSetterDeclaration } from "unwritten:interpreter:typeguards/declarations";
import { EntityKind } from "unwritten:interpreter/enums/entity";

import type { Symbol } from "typescript";

import type { AccessorEntity } from "unwritten:interpreter:type-definitions/entities";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createAccessorEntity(ctx: InterpreterContext, symbol: Symbol): AccessorEntity {

  const declarations = symbol.getDeclarations() ?? [];

  const getter = declarations.some(declaration => isGetterDeclaration(ctx, declaration))
    ? createGetterEntity(ctx, symbol)
    : undefined;

  const setter = declarations.some(declaration => isSetterDeclaration(ctx, declaration))
    ? createSetterEntity(ctx, symbol)
    : undefined;

  const name = getNameBySymbol(ctx, symbol);
  const symbolId = getSymbolId(ctx, symbol);
  const kind = EntityKind.Accessor;

  return {
    getter,
    kind,
    name,
    setter,
    symbolId
  };

}
