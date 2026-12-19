import { convertTypeForInlineType } from "unwritten:renderer/markup/ast-converter/shared/type";
import { encapsulate } from "unwritten:renderer/markup/utils/renderer";
import { getRenderConfig } from "unwritten:renderer/utils/config";

import type { JSDocType } from "unwritten:interpreter:type-definitions/jsdoc";
import type { MarkupRenderContext } from "unwritten:renderer/markup/types-definitions/markup";
import type { ConvertedJSDocType } from "unwritten:renderer/markup/types-definitions/renderer";


export function convertJSDocType(ctx: MarkupRenderContext, jsdocType: JSDocType): ConvertedJSDocType {

  const renderConfig = getRenderConfig(ctx);

  return jsdocType.type
    ? convertTypeForInlineType(ctx, jsdocType.type)
    : encapsulate(jsdocType.name ?? "", renderConfig.typeEncapsulation);

}
