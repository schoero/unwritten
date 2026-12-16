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

import type { Model } from "unwritten:interpreter:type-definitions/model";
import type {
  AnonymousTypeReferenceType,
  MultilineType,
  Type,
  TypeReferenceType
} from "unwritten:interpreter:type-definitions/types";


// A reference with a target renders as a link. Every other reference shows the structure of the type it points to.
export function isMultilineType(model: Model, type: Type): type is AnonymousTypeReferenceType | MultilineType | TypeReferenceType {

  if(isTypeReferenceType(type)){
    return type.target === undefined && isMultilineType(model, resolveType(model, type));
  }

  if(isAnonymousTypeReferenceType(type)){
    return isMultilineType(model, resolveType(model, type));
  }

  return isArrayType(type) ||
    isObjectType(type) ||
    isObjectLiteralType(type) ||
    isFunctionType(type) ||
    isTypeLiteralType(type) ||
    isClassType(type) ||
    isConditionalType(type) ||
    isInterfaceType(type) ||
    isMultilineUnionType(model, type) ||
    isIntersectionType(type) ||
    isIndexedAccessType(type) ||
    isTupleType(type);

}

export function isMultilineUnionType(model: Model, type: Type): boolean {
  return isUnionType(type) && (type.types.some(type => isMultilineType(model, type)) || type.types.length > 10);
}
