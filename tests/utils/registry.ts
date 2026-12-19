import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";
import type { MarkupRenderContext } from "unwritten:renderer:markup/types-definitions/markup";


export function attachTestRegistry(ctx: MarkupRenderContext): void {
  ctx.links = [
    {
      _anonymousCount: 0,
      anchorIds: new Map(),
      dst: "index.md",
      id: 0 as SymbolId,
      links: new Map(),
      name: "index",
      src: "/index.ts"
    }
  ];
  ctx.currentFile = ctx.links.at(0)!;
}
