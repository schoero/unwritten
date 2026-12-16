import { createObjectLikeType } from "unwritten:interpreter:ast/types/index";
import { TypeKind } from "unwritten:interpreter/enums/type";

import type { ObjectType } from "typescript";

import type { TypeLiteralType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createTypeLiteralType(ctx: InterpreterContext, type: ObjectType): TypeLiteralType {
  return createObjectLikeType(ctx, type, TypeKind.TypeLiteral);
}
