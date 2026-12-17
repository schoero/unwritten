import { getSymbolId, getTypeId } from "unwritten:interpreter:ast/shared/id";
import { getNameByType } from "unwritten:interpreter:ast/shared/name";
import { getPositionByType } from "unwritten:interpreter:ast/shared/position";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { isTypeReferenceType } from "unwritten:interpreter/typeguards/types";

import { getTypeByType } from "../type";

import type { Type } from "typescript";

import type { UnresolvedType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createUnresolvedType(ctx: InterpreterContext, type: Type): UnresolvedType {

  const kind = TypeKind.Unresolved;

  const symbolId = type.symbol ? getSymbolId(ctx, type.symbol) : undefined;
  const typeId = getTypeId(ctx, type);
  const position = getPositionByType(ctx, type);
  const name = getNameByType(ctx, type) ?? ctx.checker.typeToString(type);

  const typeArguments = isTypeReferenceType(ctx, type)
    ? ctx.checker.getTypeArguments(type).map(typeArgument => getTypeByType(ctx, typeArgument))
    : undefined;

  return {
    kind,
    name,
    position,
    symbolId,
    typeArguments,
    typeId
  };

}
