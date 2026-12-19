import { renderNode } from "unwritten:renderer/index";
import { createAnchorNode } from "unwritten:renderer/markup/utils/nodes";
import { encapsulate } from "unwritten:renderer/markup/utils/renderer";
import { getRenderConfig } from "unwritten:renderer/utils/config";

import type { JSDocReference } from "unwritten:interpreter:type-definitions/jsdoc";
import type { MarkupRenderContext } from "unwritten:renderer/markup/types-definitions/markup";
import type { ConvertedJSDocReference } from "unwritten:renderer/markup/types-definitions/renderer";


export function convertJSDocReference(ctx: MarkupRenderContext, jsdocReference: JSDocReference): ConvertedJSDocReference {

  const renderConfig = getRenderConfig(ctx);

  const name = jsdocReference.name ?? "";
  const encapsulatedName = encapsulate(name, renderConfig.typeEncapsulation);

  if(jsdocReference.target === undefined){
    return encapsulatedName;
  }

  return createAnchorNode(name, jsdocReference.target, renderNode(ctx, encapsulatedName));

}
