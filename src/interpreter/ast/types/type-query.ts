import { resolveTarget } from "unwritten:interpreter/ast/symbol";
import { TypeKind } from "unwritten:interpreter/enums/type";

import { ensureTypeOfNode, getTypeByTypeNode } from "../type";

import type { TypeQueryNode } from "typescript";

import type { TypeQueryType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createTypeQueryType(ctx: InterpreterContext, typeNode: TypeQueryNode): TypeQueryType {

  const typeId = ensureTypeOfNode(ctx, typeNode);

  const symbol = ctx.checker.getSymbolAtLocation(typeNode.exprName);
  const target = symbol && resolveTarget(ctx, symbol);

  const typeArguments = typeNode.typeArguments?.map(typeArgument => getTypeByTypeNode(ctx, typeArgument));

  const name = typeNode.exprName.getText();
  const kind = TypeKind.TypeQuery;

  return {
    kind,
    name,
    target,
    typeArguments,
    typeId
  };

}
