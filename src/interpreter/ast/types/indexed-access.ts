import { getTypeId } from "unwritten:interpreter/ast/shared/id";
import { TypeKind } from "unwritten:interpreter/enums/type";

import { getTypeByType, getTypeByTypeNode, getTypeOfTypeNode } from "../type";

import type { IndexedAccessTypeNode, IndexedAccessType as TSIndexedAccessType } from "typescript";

import type { IndexedAccessType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createIndexedAccessType(ctx: InterpreterContext, indexedAccessType: TSIndexedAccessType): IndexedAccessType {

  const indexType = getTypeByType(ctx, indexedAccessType.indexType);
  const objectType = getTypeByType(ctx, indexedAccessType.objectType);

  const typeId = getTypeId(ctx, indexedAccessType);
  const baseConstraint = ctx.checker.getBaseConstraintOfType(indexedAccessType);
  const type = baseConstraint && getTypeByType(ctx, baseConstraint);

  const kind = TypeKind.IndexedAccess;

  return {
    indexType,
    kind,
    objectType,
    type,
    typeId
  };

}

export function createIndexedAccessTypeByTypeNode(ctx: InterpreterContext, typeNode: IndexedAccessTypeNode): IndexedAccessType {

  const indexType = getTypeByTypeNode(ctx, typeNode.indexType);
  const objectType = getTypeByTypeNode(ctx, typeNode.objectType);
  const type = getTypeOfTypeNode(ctx, typeNode);
  const typeId = getTypeId(ctx, ctx.checker.getTypeFromTypeNode(typeNode));

  const kind = TypeKind.IndexedAccess;

  return {
    indexType,
    kind,
    objectType,
    type,
    typeId
  };

}
