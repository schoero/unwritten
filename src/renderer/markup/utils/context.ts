import { getRenderConfig } from "unwritten:renderer/utils/config";

import type { SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
import type { MarkupRenderContext } from "unwritten:renderer/markup/types-definitions/markup";


export function isRenderParentNamesEnabled(ctx: MarkupRenderContext, target: "documentation" | "tableOfContents"): boolean {
  const renderConfig = getRenderConfig(ctx);
  return renderConfig.renderParentNames === true || renderConfig.renderParentNames === target;
}

export function renderMemberContext(ctx: MarkupRenderContext, target: "documentation" | "tableOfContents", name?: string): string {

  return isRenderParentNamesEnabled(ctx, target)
    ? [
      ...ctx.memberContext,
      ...name
        ? [name]
        : []
    ].join(".")
    : name ?? "";

}

export function withIndentation<RenderContext extends MarkupRenderContext, ReturnType, Args>(ctx: RenderContext, callback: (ctx: RenderContext, ...args: Args[]) => ReturnType, ...args: Args[]): ReturnType {
  ctx.indentation++;
  const result = callback(ctx, ...args);
  ctx.indentation--;
  return result;
}

export function withMemberContext<RenderContext extends MarkupRenderContext, ReturnType>(ctx: RenderContext, contextName: string, callback: (ctx: RenderContext) => ReturnType): ReturnType {
  const memberContext = ctx.memberContext;
  ctx.memberContext = [...memberContext, contextName];
  try {
    return callback(ctx);
  } finally {
    ctx.memberContext = memberContext;
  }
}

export function withTypeExpansion<RenderContext extends MarkupRenderContext, ReturnType>(ctx: RenderContext, typeId: TypeId, callback: (ctx: RenderContext) => ReturnType): ReturnType {

  const outerExpansion = ctx.typeExpansion;
  const expansion = outerExpansion ?? { expandedTypeIds: new Set(), expandingTypeIds: [], repeatedExpansions: 0 };

  if(expansion.expandedTypeIds.has(typeId)){
    expansion.repeatedExpansions++;
  }

  expansion.expandedTypeIds.add(typeId);
  expansion.expandingTypeIds.push(typeId);
  ctx.typeExpansion = expansion;

  try {
    return callback(ctx);
  } finally {
    expansion.expandingTypeIds.pop();
    ctx.typeExpansion = outerExpansion;
  }

}

export function withNamespace<RenderContext extends MarkupRenderContext, ReturnType>(ctx: RenderContext, namespaceId: SymbolId, callback: (ctx: RenderContext) => ReturnType): ReturnType {
  const namespaceIds = ctx.namespaceIds;
  ctx.namespaceIds = [...namespaceIds, namespaceId];
  try {
    return callback(ctx);
  } finally {
    ctx.namespaceIds = namespaceIds;
  }
}

export function withNesting<RenderContext extends MarkupRenderContext, ReturnType>(ctx: RenderContext, callback: (ctx: RenderContext) => ReturnType): ReturnType {
  const initialNesting = ctx.nesting;
  ctx.nesting++;
  const result = callback(ctx);
  initialNesting !== ctx.nesting && ctx.nesting--;
  return result;
}
