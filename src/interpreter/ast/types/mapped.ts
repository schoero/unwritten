import { getPositionByDeclaration } from "unwritten:interpreter:ast/shared/position";
import { ensureEntity } from "unwritten:interpreter/ast/symbol";
import { ensureTypeOfNode, getTypeByTypeNode } from "unwritten:interpreter/ast/type";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { assert } from "unwritten:utils:general";

import type { MappedTypeNode } from "typescript";

import type { MappedType } from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


export function createMappedTypeByTypeNode(ctx: InterpreterContext, typeNode: MappedTypeNode): MappedType {

  const kind = TypeKind.Mapped;

  const optional = typeNode.questionToken !== undefined;
  const readonly = typeNode.readonlyToken !== undefined;

  const typeId = ensureTypeOfNode(ctx, typeNode);
  const position = getPositionByDeclaration(ctx, typeNode);

  const typeParameterSymbol = ctx.checker.getSymbolAtLocation(typeNode.typeParameter.name);
  assert(typeParameterSymbol, "Type parameter symbol of mapped type not found");
  const typeParameter = ensureEntity(ctx, typeParameterSymbol);

  const valueType = typeNode.type && getTypeByTypeNode(ctx, typeNode.type);

  return {
    kind,
    optional,
    position,
    readonly,
    typeId,
    typeParameter,
    valueType
  };

}
