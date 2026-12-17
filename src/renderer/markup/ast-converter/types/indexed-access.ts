import { convertType, convertTypeForInlineType } from "unwritten:renderer:markup/ast-converter/shared/type";
import { isTargetReferencedByName } from "unwritten:renderer/markup/utils/documentation";
import { isMultilineUnionType } from "unwritten:renderer/markup/utils/types";
import { isTypeReferenceType, isUnionType } from "unwritten:typeguards/types";
import { resolveType } from "unwritten:utils/model";

import type { IndexedAccessType, Type } from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type {
  ConvertedIndexedAccessTypeInline,
  ConvertedIndexedAccessTypeMultiline
} from "unwritten:renderer:markup/types-definitions/renderer";


export function convertIndexedAccessTypeInline(ctx: MarkupRenderContext, indexedAccessType: IndexedAccessType): ConvertedIndexedAccessTypeInline {

  if(indexedAccessType.type){
    return convertTypeForInlineType(ctx, indexedAccessType.type);
  }

  const objectType = convertTypeForInlineType(ctx, indexedAccessType.objectType);

  return [
    isRenderedAsUnionMembers(ctx, indexedAccessType.objectType)
      ? ["(", objectType, ")"]
      : objectType,
    "[",
    convertTypeForInlineType(ctx, indexedAccessType.indexType),
    "]"
  ];

}

export function convertIndexedAccessTypeMultiline(ctx: MarkupRenderContext, indexedAccessType: IndexedAccessType): ConvertedIndexedAccessTypeMultiline | undefined {
  if(indexedAccessType.type){
    return convertType(ctx, indexedAccessType.type).multilineType;
  }
}


function isRenderedAsUnionMembers(ctx: MarkupRenderContext, type: Type): boolean {

  if(isTypeReferenceType(type) && isTargetReferencedByName(ctx, type.target)){
    return false;
  }

  const resolvedType = resolveType(ctx.model, type);

  return isUnionType(resolvedType) && !isMultilineUnionType(ctx, resolvedType);

}
