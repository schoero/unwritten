import { renderNode } from "unwritten:renderer/index";
import { createAnchorNode } from "unwritten:renderer/markup/utils/nodes";
import { spaceBetween } from "unwritten:renderer/markup/utils/renderer";
import { convertTypeArguments } from "unwritten:renderer/markup/utils/type-arguments";

import type { TypeQueryType } from "unwritten:interpreter:type-definitions/types";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";
import type { ConvertedTypeQueryTypeInline } from "unwritten:renderer:markup/types-definitions/renderer";


export function convertTypeQueryTypeInline(ctx: MarkupRenderContext, typeQueryType: TypeQueryType): ConvertedTypeQueryTypeInline {

  const name = typeQueryType.name ?? "";

  const convertedName = typeQueryType.target === undefined
    ? name
    : createAnchorNode(name, typeQueryType.target, renderNode(ctx, name));

  const typeArguments = typeQueryType.typeArguments && typeQueryType.typeArguments.length > 0 &&
    convertTypeArguments(ctx, typeQueryType.typeArguments);

  return [
    ...spaceBetween(
      "typeof",
      convertedName
    ),
    typeArguments
  ];

}
