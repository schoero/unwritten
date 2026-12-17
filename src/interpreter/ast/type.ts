import { getTypeId } from "unwritten:interpreter:ast/shared/id";
import { getNameBySymbol, getNameByType } from "unwritten:interpreter:ast/shared/name";
import {
  createAnyType,
  createArrayType,
  createArrayTypeByArrayTypeNode,
  createBigIntLiteralType,
  createBigIntType,
  createBooleanLiteralType,
  createBooleanType,
  createClassType,
  createConditionalType,
  createConditionalTypeByTypeNode,
  createExpressionType,
  createFunctionType,
  createIndexedAccessType,
  createIndexedAccessTypeByTypeNode,
  createInterfaceByType,
  createIntersectionType,
  createMappedTypeByTypeNode,
  createNeverType,
  createNullType,
  createNumberLiteralType,
  createNumberType,
  createObjectLikeType,
  createObjectLiteralByType,
  createStringLiteralType,
  createStringType,
  createSymbolType,
  createTemplateLiteralType,
  createTupleByTupleTypeNode,
  createTupleTypeByTypeReference,
  createTypeLiteralType,
  createTypeParameterType,
  createTypeQueryType,
  createTypeReferenceByTypeNode,
  createUndefinedType,
  createUnionType,
  createUnionTypeByTypeNode,
  createUnknownType,
  createUnresolvedType,
  createVoidType
} from "unwritten:interpreter:ast/types/index";
import {
  isArrayTypeNode,
  isConditionalTypeNode,
  isConstructorTypeNode,
  isExpressionWithTypeArguments,
  isFunctionTypeNode,
  isIndexedAccessTypeNode,
  isMappedTypeNode,
  isParenthesizedTypeNode,
  isTemplateLiteralTypeNode,
  isTupleTypeNode,
  isTypeLiteralNode,
  isTypeQueryNode,
  isTypeReferenceNode,
  isUnionTypeNode
} from "unwritten:interpreter:typeguards/type-nodes";
import {
  isAnonymousType,
  isAnyType,
  isArrayTypeReferenceType,
  isBigIntLiteralType,
  isBigIntType,
  isBooleanLiteralType,
  isBooleanType,
  isClassOrInterfaceInstanceType,
  isClassType,
  isConditionalType,
  isErrorType,
  isFunctionLikeType,
  isIndexedAccessType,
  isInterfaceType,
  isIntersectionType,
  isNeverType,
  isNullType,
  isNumberLiteralType,
  isNumberType,
  isObjectLiteralType,
  isObjectType,
  isStringLiteralType,
  isStringType,
  isSymbolType,
  isThisType,
  isTupleTypeReferenceType,
  isTypeLiteralType,
  isTypeParameterType,
  isTypeReferenceType,
  isUndefinedType,
  isUnionType,
  isUnknownType,
  isVoidType
} from "unwritten:interpreter:typeguards/types";
import { enqueueBuild } from "unwritten:interpreter:utils/queue";
import { resolveTarget } from "unwritten:interpreter/ast/symbol";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { isSymbolExcluded } from "unwritten:utils/exclude";

import type { Declaration, Symbol, ObjectType as TSObjectType, Type as TSType, TypeNode } from "typescript";

import type { DiscoveryChain } from "unwritten:interpreter:type-definitions/build";
import type { TypeId } from "unwritten:interpreter:type-definitions/shared";
import type {
  PrimitiveType,
  StoredType,
  TruncatedType,
  Type,
  TypeReferenceType
} from "unwritten:interpreter:type-definitions/types";
import type { InterpreterContext } from "unwritten:type-definitions/context";


const MAX_RECURSION_DEPTH = 3;


export function getTypeByType(ctx: InterpreterContext, type: TSType): Type {
  return getReferenceByType(ctx, type, getNamedOrigin(ctx, type));
}


function getReferenceByType(ctx: InterpreterContext, type: TSType, origin: Symbol | undefined): Type {

  if(!isTypeExcluded(ctx, type)){
    const primitiveType = interpretPrimitiveType(ctx, type);
    if(primitiveType){
      return primitiveType;
    }
  }

  const typeId = getTypeId(ctx, type);

  if(!isTypeStoredOrPending(ctx, typeId) && isDeeplyNestedType(ctx, type)){
    return createTruncatedType(ctx, type, origin);
  }

  ensureType(ctx, type);

  return origin
    ? createNamedTypeReference(ctx, type, origin, typeId)
    : { kind: TypeKind.AnonymousTypeReference, typeId };

}


export function getTypeByTypeNode(ctx: InterpreterContext, typeNode: TypeNode): Type {

  if(isParenthesizedTypeNode(ctx, typeNode)){
    return getTypeByTypeNode(ctx, typeNode.type);
  } else if(isTypeReferenceNode(ctx, typeNode)){
    return createTypeReferenceByTypeNode(ctx, typeNode);
  } else if(isExpressionWithTypeArguments(ctx, typeNode)){
    return createExpressionType(ctx, typeNode);
  } else if(isArrayTypeNode(ctx, typeNode)){
    return createArrayTypeByArrayTypeNode(ctx, typeNode);
  } else if(isTupleTypeNode(ctx, typeNode)){
    return createTupleByTupleTypeNode(ctx, typeNode);
  } else if(isTypeQueryNode(ctx, typeNode)){
    return createTypeQueryType(ctx, typeNode);
  } else if(isTemplateLiteralTypeNode(ctx, typeNode)){
    return createTemplateLiteralType(ctx, typeNode);
  } else if(isMappedTypeNode(ctx, typeNode)){
    return createMappedTypeByTypeNode(ctx, typeNode);
  } else if(isConditionalTypeNode(ctx, typeNode)){
    return createConditionalTypeByTypeNode(ctx, typeNode);
  } else if(isUnionTypeNode(ctx, typeNode)){
    return createUnionTypeByTypeNode(ctx, typeNode);
  } else if(isIndexedAccessTypeNode(ctx, typeNode)){
    return createIndexedAccessTypeByTypeNode(ctx, typeNode);
  }

  // These nodes create a type of their own, so the type belongs to the node and stays inline.
  if(
    isTypeLiteralNode(ctx, typeNode) ||
    isFunctionTypeNode(ctx, typeNode) ||
    isConstructorTypeNode(ctx, typeNode)
  ){
    return interpretType(ctx, ctx.checker.getTypeFromTypeNode(typeNode));
  }

  return getTypeOfTypeNode(ctx, typeNode);

}


export function getTypeOfTypeNode(ctx: InterpreterContext, typeNode: TypeNode): Type {

  const type = ctx.checker.getTypeFromTypeNode(typeNode);

  // The body of a type alias creates the type the alias names. Referring to the alias there would refer to itself.
  return isTypeAliasBody(ctx, typeNode)
    ? getReferenceByType(ctx, type, undefined)
    : getTypeByType(ctx, type);

}


export function getTypeBySymbol(ctx: InterpreterContext, symbol: Symbol, declaration?: Declaration): Type {

  const typeNode = declaration && getTypeNodeByDeclaration(ctx, declaration);
  const type = declaration
    ? ctx.checker.getTypeOfSymbolAtLocation(symbol, declaration)
    : ctx.checker.getTypeOfSymbol(symbol);

  return getTypeByTypeNodeOrType(ctx, typeNode, type);

}


export function getTypeByDeclaration(ctx: InterpreterContext, declaration: Declaration): Type {

  const typeNode = getTypeNodeByDeclaration(ctx, declaration);
  const type = ctx.checker.getTypeAtLocation(declaration);

  return getTypeByTypeNodeOrType(ctx, typeNode, type);

}


// A type node describes the declaration it belongs to. Symbols and signatures that the checker derives from the declaration, like the members of an instantiated generic, share the type node, but not always its type.
export function getTypeByTypeNodeOrType(ctx: InterpreterContext, typeNode: TypeNode | undefined, type: TSType): Type {
  return typeNode && isTypeOfTypeNode(ctx, type, typeNode)
    ? getTypeByTypeNode(ctx, typeNode)
    : getTypeByType(ctx, type);
}


// Optional declarations add `undefined` to the type of their type node.
function isTypeOfTypeNode(ctx: InterpreterContext, type: TSType, typeNode: TypeNode): boolean {

  const typeOfTypeNode = ctx.checker.getTypeFromTypeNode(typeNode);

  if(type === typeOfTypeNode){
    return true;
  }

  const definedTypes = getDefinedTypes(ctx, type);
  const definedTypesOfTypeNode = getDefinedTypes(ctx, typeOfTypeNode);

  return definedTypes.length === definedTypesOfTypeNode.length &&
    definedTypes.every(definedType => definedTypesOfTypeNode.includes(definedType));

}


function getDefinedTypes(ctx: InterpreterContext, type: TSType): TSType[] {
  const types = isUnionType(ctx, type) ? type.types : [type];
  return types.filter(type => !isUndefinedType(ctx, type));
}


// The type of a node is finite, so it doesn't need the expansion limit.
export function ensureTypeOfNode(ctx: InterpreterContext, typeNode: TypeNode): TypeId {
  return ensureType(ctx, ctx.checker.getTypeFromTypeNode(typeNode));
}


function ensureType(ctx: InterpreterContext, type: TSType): TypeId {

  const typeId = getTypeId(ctx, type);

  if(isTypeStoredOrPending(ctx, typeId)){
    return typeId;
  }

  ctx.pending.types.add(typeId);

  const identity = getRecursionIdentity(ctx, type);
  const chain: DiscoveryChain | undefined = identity
    ? { identity, parent: ctx.chain, typeId }
    : ctx.chain;

  enqueueBuild(ctx, ctx => {
    ctx.model.types[typeId] = interpretType(ctx, type);
    ctx.pending.types.delete(typeId);
  }, chain);

  return typeId;

}


function isTypeStoredOrPending(ctx: InterpreterContext, typeId: TypeId): boolean {
  return typeId in ctx.model.types || ctx.pending.types.has(typeId);
}


function isTypeExcluded(ctx: InterpreterContext, type: TSType): boolean {
  return !!type.getSymbol() && isSymbolExcluded(ctx, type.symbol, getNameByType(ctx, type));
}


// Mirrors TypeScript's `getAliasSymbolForTypeNode`, which attaches the alias to the type of its body.
function isTypeAliasBody(ctx: InterpreterContext, typeNode: TypeNode): boolean {

  const { ts } = ctx.dependencies;

  let host = typeNode.parent;

  while(ts.isParenthesizedTypeNode(host) || ts.isTypeOperatorNode(host) && host.operator === ts.SyntaxKind.ReadonlyKeyword){
    host = host.parent;
  }

  return ts.isTypeAliasDeclaration(host);

}


function getTypeNodeByDeclaration(ctx: InterpreterContext, declaration: Declaration): TypeNode | undefined {
  if("type" in declaration && declaration.type){
    return declaration.type as TypeNode;
  }
}


// The declaration a reader can look up for this type: an alias, a class, an interface, an enum or a type parameter.
function getNamedOrigin(ctx: InterpreterContext, type: TSType): Symbol | undefined {

  const { ts } = ctx.dependencies;

  if(type.aliasSymbol){
    return type.aliasSymbol;
  }

  if(isArrayTypeReferenceType(ctx, type) || isTupleTypeReferenceType(ctx, type)){
    return;
  }

  const symbol = type.getSymbol();

  if(!symbol){
    return;
  }

  if(isClassOrInterfaceInstanceType(ctx, type) || (symbol.flags & ts.SymbolFlags.Enum) !== 0){
    return symbol;
  }

  if(isTypeParameterType(ctx, type) && !isThisType(ctx, type)){
    return symbol;
  }

}


function createNamedTypeReference(ctx: InterpreterContext, type: TSType, origin: Symbol, typeId: TypeId): TypeReferenceType {

  const name = getNameBySymbol(ctx, origin);
  const target = resolveTarget(ctx, origin);
  const typeArguments = getTypeArgumentsOfOrigin(ctx, type);
  const kind = TypeKind.TypeReference;

  return {
    kind,
    name,
    target,
    typeArguments,
    typeId
  };

}


function createTruncatedType(ctx: InterpreterContext, type: TSType, origin: Symbol | undefined): TruncatedType {

  const kind = TypeKind.Truncated;

  if(!origin){
    return { kind };
  }

  const name = getNameBySymbol(ctx, origin);
  const target = resolveTarget(ctx, origin);
  const typeArguments = getTypeArgumentsOfOrigin(ctx, type);

  return {
    kind,
    name,
    target,
    typeArguments
  };

}


function getTypeArgumentsOfOrigin(ctx: InterpreterContext, type: TSType): Type[] | undefined {

  // References to classes and interfaces carry an extra argument for `this`, which TypeScript's own printer cuts off as well.
  const typeArguments = type.aliasSymbol
    ? type.aliasTypeArguments
    : isTypeReferenceType(ctx, type)
      ? ctx.checker.getTypeArguments(type).slice(0, type.target.typeParameters?.length ?? 0)
      : undefined;

  return typeArguments && typeArguments.length > 0
    ? typeArguments.map(typeArgument => getTypeByType(ctx, typeArgument))
    : undefined;

}


// The origin of a type that recursion keeps instantiating anew. It follows TypeScript's `getRecursionIdentity`.
function getRecursionIdentity(ctx: InterpreterContext, type: TSType): Symbol | undefined {

  const { ts } = ctx.dependencies;

  if(type.aliasSymbol){
    return type.aliasSymbol;
  }

  if(!isObjectType(ctx, type) || isArrayTypeReferenceType(ctx, type) || isTupleTypeReferenceType(ctx, type)){
    return;
  }

  const symbol = type.getSymbol();

  // The static side of a class shares its symbol with the instance side.
  if(!symbol || isAnonymousType(ctx, type) && (symbol.flags & ts.SymbolFlags.Class) !== 0){
    return;
  }

  return symbol;

}


// Follows TypeScript's `isDeeplyNestedType`: a recursion that keeps creating new instantiations of the same origin creates them with rising ids.
function isDeeplyNestedType(ctx: InterpreterContext, type: TSType): boolean {

  const identity = getRecursionIdentity(ctx, type);

  if(!identity){
    return false;
  }

  const occurrences: TypeId[] = [];

  for(let link = ctx.chain; link; link = link.parent){
    if(link.identity === identity){
      occurrences.push(link.typeId);
    }
  }

  let count = 0;
  let previousTypeId = 0;

  for(const occurrence of occurrences.reverse()){
    if(occurrence >= previousTypeId){
      count++;
      if(count >= MAX_RECURSION_DEPTH){
        return true;
      }
    }
    previousTypeId = occurrence;
  }

  return false;

}


function interpretType(ctx: InterpreterContext, type: TSType): StoredType {

  if(isTypeExcluded(ctx, type) || isErrorType(ctx, type)){
    return createUnresolvedType(ctx, type);
  }

  if(isObjectType(ctx, type)){
    return interpretObjectType(ctx, type);
  }

  const primitiveType = interpretPrimitiveType(ctx, type);

  if(primitiveType){
    return primitiveType;
  }

  if(isUnionType(ctx, type)){
    return createUnionType(ctx, type);
  } else if(isIntersectionType(ctx, type)){
    return createIntersectionType(ctx, type);
  } else if(isTypeParameterType(ctx, type)){
    return createTypeParameterType(ctx, type);
  } else if(isIndexedAccessType(ctx, type)){
    return createIndexedAccessType(ctx, type);
  } else if(isConditionalType(ctx, type)){
    return createConditionalType(ctx, type);
  }

  return createUnresolvedType(ctx, type);

}


function interpretPrimitiveType(ctx: InterpreterContext, type: TSType): PrimitiveType | undefined {
  if(isStringLiteralType(ctx, type)){
    return createStringLiteralType(ctx, type);
  } else if(isNumberLiteralType(ctx, type)){
    return createNumberLiteralType(ctx, type);
  } else if(isBigIntLiteralType(ctx, type)){
    return createBigIntLiteralType(ctx, type);
  } else if(isBooleanLiteralType(ctx, type)){
    return createBooleanLiteralType(ctx, type);
  } else if(isStringType(ctx, type)){
    return createStringType(ctx, type);
  } else if(isNumberType(ctx, type)){
    return createNumberType(ctx, type);
  } else if(isBooleanType(ctx, type)){
    return createBooleanType(ctx, type);
  } else if(isBigIntType(ctx, type)){
    return createBigIntType(ctx, type);
  } else if(isVoidType(ctx, type)){
    return createVoidType(ctx, type);
  } else if(isUndefinedType(ctx, type)){
    return createUndefinedType(ctx, type);
  } else if(isNullType(ctx, type)){
    return createNullType(ctx, type);
  } else if(isAnyType(ctx, type)){
    return createAnyType(ctx, type);
  } else if(isUnknownType(ctx, type)){
    return createUnknownType(ctx, type);
  } else if(isNeverType(ctx, type)){
    return createNeverType(ctx, type);
  } else if(isSymbolType(ctx, type)){
    return createSymbolType(ctx, type);
  }
}


function interpretObjectType(ctx: InterpreterContext, type: TSObjectType): StoredType {

  if(isTupleTypeReferenceType(ctx, type)){
    return createTupleTypeByTypeReference(ctx, type);
  } else if(isArrayTypeReferenceType(ctx, type)){
    return createArrayType(ctx, type);
  }

  if(isFunctionLikeType(ctx, type)){
    return createFunctionType(ctx, type);
  } else if(isTypeLiteralType(ctx, type)){
    return createTypeLiteralType(ctx, type);
  } else if(isObjectLiteralType(ctx, type)){
    return createObjectLiteralByType(ctx, type);
  } else if(isInterfaceType(ctx, type)){
    return createInterfaceByType(ctx, type);
  } else if(isClassType(ctx, type)){
    return createClassType(ctx, type);
  }

  return createObjectLikeType(ctx, type);

}
