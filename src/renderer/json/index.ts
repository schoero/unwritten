import { EntityKind } from "unwritten:interpreter/enums/entity";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { getDestinationFilePath } from "unwritten:renderer/markup/utils/file";
import { getRenderConfig } from "unwritten:renderer/utils/config";
import { getEntities } from "unwritten:utils/model";

import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { JSONRenderContext, JSONRenderer } from "unwritten:renderer:json:type-definitions/renderer";
import type { RenderContext } from "unwritten:type-definitions/context";
import type { Renderer, RenderOutput } from "unwritten:type-definitions/renderer";


export const JSON_OUTPUT_VERSION = 1;


export function isJSONRenderer(renderer: Renderer): renderer is JSONRenderer {
  return renderer.name === BuiltInRenderers.JSON;
}

function verifyRenderer(renderer: Renderer): asserts renderer is JSONRenderer {
  if(!isJSONRenderer(renderer)){
    throw new Error(`Renderer '${renderer.name}' is not a JSON renderer.`);
  }
}

function verifyContext(ctx: RenderContext): asserts ctx is JSONRenderContext {
  verifyRenderer(ctx.renderer);
}

const jsonRenderer: JSONRenderer = {
  fileExtension: ".json",
  name: BuiltInRenderers.JSON,

  render(ctx: RenderContext, model: Model) {

    // Initialize the context
    verifyContext(ctx);

    // Render
    const renderConfig = getRenderConfig(ctx);
    const sourceFiles = getEntities(model, model.sourceFiles, EntityKind.SourceFile);

    return sourceFiles.reduce<RenderOutput>((files, sourceFile) => {

      const renderedContent = JSON.stringify({
        entities: model.entities,
        sourceFile: sourceFile.symbolId,
        types: model.types,
        version: JSON_OUTPUT_VERSION
      }, undefined, renderConfig.indentation);

      const destination = getDestinationFilePath(ctx, sourceFiles, sourceFile);

      files[destination] = renderedContent;
      return files;

    }, {});

  }

};

export default jsonRenderer;
