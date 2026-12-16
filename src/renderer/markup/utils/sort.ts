import type { ExportableEntity } from "unwritten:interpreter/type-definitions/entities";
import type { MarkupRenderContext } from "unwritten:renderer/markup/types-definitions/markup";


export function sortExportableEntities(ctx: MarkupRenderContext, entities: ExportableEntity[]): ExportableEntity[] {
  return sortByRenderOrder(ctx, entities, entity => entity);
}

export function sortByRenderOrder<Item>(ctx: MarkupRenderContext, items: Item[], entityOf: (item: Item) => ExportableEntity): Item[] {

  const order = ctx.config.renderConfig[ctx.renderer.name].renderOrder;

  return [...items].sort((a, b) => {
    const aIndex = order.indexOf(entityOf(a).kind);
    const bIndex = order.indexOf(entityOf(b).kind);
    return aIndex - bIndex;
  });

}
