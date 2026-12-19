import type {
  ArrayTypeNode,
  ConditionalTypeNode,
  ConstructorTypeNode,
  Declaration,
  ExpressionWithTypeArguments,
  FunctionTypeNode,
  IndexedAccessTypeNode,
  MappedTypeNode,
  Node,
  OptionalTypeNode,
  ParenthesizedTypeNode,
  RestTypeNode,
  Symbol,
  TemplateLiteralTypeNode,
  TupleTypeNode,
  Type,
  TypeLiteralNode,
  TypeNode,
  TypeQueryNode,
  TypeReferenceNode,
  UnionTypeNode
} from "typescript";

import type { InterpreterContext } from "unwritten:type-definitions/context";


export function isArrayTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is ArrayTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isArrayTypeNode(typeNode);
}

export function isArrayTypeReferenceTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is TypeReferenceNode {
  const { ts } = ctx.dependencies;
  return isTypeReferenceNode(ctx, typeNode) && typeNode.typeName.getText() === "Array" && typeNode.typeArguments?.length === 1;
}

export function isConditionalTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is ConditionalTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isConditionalTypeNode(typeNode);
}

export function isConstructorTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is ConstructorTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isConstructorTypeNode(typeNode);
}

export function isExpressionWithTypeArguments(ctx: InterpreterContext, typeNode: TypeNode): typeNode is ExpressionWithTypeArguments {
  const { ts } = ctx.dependencies;
  return ts.isExpressionWithTypeArguments(typeNode);
}

export function isFunctionTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is FunctionTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isFunctionTypeNode(typeNode);
}

export function isIndexedAccessTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is IndexedAccessTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isIndexedAccessTypeNode(typeNode);
}

export function isMappedTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is MappedTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isMappedTypeNode(typeNode);
}

export function isOptionalTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is OptionalTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isOptionalTypeNode(typeNode);
}

export function isParenthesizedTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is ParenthesizedTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isParenthesizedTypeNode(typeNode);
}

export function isRestTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is RestTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isRestTypeNode(typeNode);
}

export function isTemplateLiteralTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is TemplateLiteralTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isTemplateLiteralTypeNode(typeNode);
}

export function isThisTypeNode(ctx: InterpreterContext, typeNode: TypeNode): boolean {
  const { ts } = ctx.dependencies;
  return ts.isThisTypeNode(typeNode);
}

export function isTupleTypeNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is TupleTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isTupleTypeNode(typeNode);
}

export function isTypeLiteralNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is TypeLiteralNode {
  const { ts } = ctx.dependencies;
  return ts.isTypeLiteralNode(typeNode);
}

export function isTypeNode(ctx: InterpreterContext, typeNodeOrSymbolOrDeclarationOrType: Declaration | Symbol | Type | TypeNode): typeNodeOrSymbolOrDeclarationOrType is TypeNode {
  const { ts } = ctx.dependencies;
  return "kind" in typeNodeOrSymbolOrDeclarationOrType && ts.isTypeNode(typeNodeOrSymbolOrDeclarationOrType);
}

export function isTypeQueryNode(ctx: InterpreterContext, node: Node): node is TypeQueryNode {
  const { ts } = ctx.dependencies;
  return ts.isTypeQueryNode(node);
}

export function isTypeReferenceNode(ctx: InterpreterContext, typeNode: TypeNode): typeNode is TypeReferenceNode {
  const { ts } = ctx.dependencies;
  return ts.isTypeReferenceNode(typeNode);
}

export function isUnionTypeNode(ctx: InterpreterContext, node: Node): node is UnionTypeNode {
  const { ts } = ctx.dependencies;
  return ts.isUnionTypeNode(node);
}
