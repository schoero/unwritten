import { getNameByTypeNode } from "unwritten:interpreter:ast/shared/name";
import { resolveTarget } from "unwritten:interpreter/ast/symbol";
import { TypeKind } from "unwritten:interpreter/enums/type";

import { ensureTypeOfNode, getTypeByTypeNode } from "../type";

import type { TypeReferenceNode } from "typescript";

import type { TypeReferenceType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createTypeReferenceByTypeNode(ctx: InterpreterContext, typeNode: TypeReferenceNode): TypeReferenceType {

  const name = getNameByTypeNode(ctx, typeNode.typeName);
  const symbol = ctx.checker.getSymbolAtLocation(typeNode.typeName);
  const target = symbol && resolveTarget(ctx, symbol);
  const typeId = ensureTypeOfNode(ctx, typeNode);

  const typeArguments = typeNode.typeArguments?.map(
    typeArgumentTypeNode => getTypeByTypeNode(ctx, typeArgumentTypeNode)
  );

  const kind = TypeKind.TypeReference;

  return {
    kind,
    name,
    target,
    typeArguments,
    typeId
  };

}
