import { isTargetReferencedByName } from "unwritten:renderer/markup/utils/documentation";
import {
  isAnonymousTypeReferenceType,
  isArrayType,
  isClassType,
  isConditionalType,
  isFunctionType,
  isIndexedAccessType,
  isInterfaceType,
  isIntersectionType,
  isObjectLiteralType,
  isObjectType,
  isTupleType,
  isTypeLiteralType,
  isTypeReferenceType,
  isUnionType
} from "unwritten:typeguards/types";
import { resolveType } from "unwritten:utils/model";

import type {
  AnonymousTypeReferenceType,
  MultilineType,
  Type,
  TypeReferenceType
} from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";


// A reference to a target with a section renders as a link. Every other reference shows the structure of the type it points to.
export function isMultilineType(ctx: MarkupRenderContext, type: Type): type is AnonymousTypeReferenceType | MultilineType | TypeReferenceType {

  if(isTypeReferenceType(type)){

    if(isTargetReferencedByName(ctx, type.target)){
      return false;
    }

    const resolvedType = resolveType(ctx.model, type);

    // `Array<string>` already shows its element type, so it only needs an expansion if the element type does.
    return type.name === "Array" && type.typeArguments && isArrayType(resolvedType)
      ? type.typeArguments.some(typeArgument => isMultilineType(ctx, typeArgument))
      : isMultilineType(ctx, resolvedType);

  }

  if(isAnonymousTypeReferenceType(type)){
    return isMultilineType(ctx, resolveType(ctx.model, type));
  }

  return isArrayType(type) ||
    isObjectType(type) ||
    isObjectLiteralType(type) ||
    isFunctionType(type) ||
    isTypeLiteralType(type) ||
    isClassType(type) ||
    isConditionalType(type) ||
    isInterfaceType(type) ||
    isMultilineUnionType(ctx, type) ||
    isIntersectionType(type) ||
    isIndexedAccessType(type) ||
    isTupleType(type);

}

export function isMultilineUnionType(ctx: MarkupRenderContext, type: Type): boolean {
  return isUnionType(type) && (type.types.some(type => isMultilineType(ctx, type)) || type.types.length > 10);
}
