import { convertReferenceByName } from "unwritten:renderer/markup/ast-converter/types/type-reference";

import type { TruncatedType } from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type { ConvertedTypeInline } from "unwritten:renderer:markup/types-definitions/renderer";


const TRUNCATED_TYPE_NAME = "…";


export function convertTruncatedTypeInline(ctx: MarkupRenderContext, truncatedType: TruncatedType): ConvertedTypeInline {
  return convertReferenceByName(ctx, truncatedType.name ?? TRUNCATED_TYPE_NAME, truncatedType.target, truncatedType.typeArguments);
}
