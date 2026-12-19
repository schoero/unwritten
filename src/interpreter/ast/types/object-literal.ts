import { createObjectLikeType } from "unwritten:interpreter:ast/types/index";
import { TypeKind } from "unwritten:interpreter/enums/type";

import type { ObjectType } from "typescript";

import type { ObjectLiteralType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createObjectLiteralByType(ctx: InterpreterContext, type: ObjectType): ObjectLiteralType {
  return createObjectLikeType(ctx, type, TypeKind.ObjectLiteral);
}
