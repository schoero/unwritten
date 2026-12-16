import { createObjectLikeType } from "unwritten:interpreter:ast/types/index";
import { TypeKind } from "unwritten:interpreter/enums/type";

import type { ObjectType } from "typescript";

import type { ClassType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createClassType(ctx: InterpreterContext, type: ObjectType): ClassType {
  return createObjectLikeType(ctx, type, TypeKind.Class);
}
