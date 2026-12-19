import {
  convertStoredTypeMultiline,
  convertTypeForInlineType
} from "unwritten:renderer/markup/ast-converter/shared/type";
import { resolveType } from "unwritten:utils/model";

import type { AnonymousTypeReferenceType } from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type {
  ConvertedTypeInline,
  ConvertedTypeMultiline
} from "unwritten:renderer:markup/types-definitions/renderer";


export function convertAnonymousTypeReferenceTypeInline(ctx: MarkupRenderContext, anonymousTypeReferenceType: AnonymousTypeReferenceType): ConvertedTypeInline {
  return convertTypeForInlineType(ctx, resolveType(ctx.model, anonymousTypeReferenceType));
}


export function convertAnonymousTypeReferenceTypeMultiline(ctx: MarkupRenderContext, anonymousTypeReferenceType: AnonymousTypeReferenceType): ConvertedTypeMultiline | undefined {
  return convertStoredTypeMultiline(ctx, anonymousTypeReferenceType);
}
