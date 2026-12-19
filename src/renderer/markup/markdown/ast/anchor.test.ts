import { expect, it } from "vitest";

import { createAnchorNode } from "unwritten:renderer:markup/utils/nodes";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { registerAnchor } from "unwritten:renderer/markup/registry/registry";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { md } from "unwritten:utils/template";

import { renderAnchorNode } from "./anchor";

import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";


scope("MarkdownRenderer", "AnchorNode", () => {

  it("should render a anchor node correctly", () => {

    const ctx = createRenderContext(BuiltInRenderers.Markdown);

    const anchor = registerAnchor(ctx, "AnchorText", 1 as SymbolId);
    const anchorNode = createAnchorNode(anchor.name, anchor.ids[0]);

    expect(renderAnchorNode(ctx, anchorNode)).toBe(md`
      [AnchorText](#anchortext)
    `);

  });

  it("should render multiple anchor nodes with the same name correctly", () => {

    const ctx = createRenderContext(BuiltInRenderers.Markdown);

    const anchor1 = registerAnchor(ctx, "AnchorText", 1 as SymbolId);
    const anchor2 = registerAnchor(ctx, "AnchorText", 2 as SymbolId);
    const anchorNode = createAnchorNode(anchor2.name, anchor2.ids[0]);

    expect(renderAnchorNode(ctx, anchorNode)).toBe(md`
      [AnchorText](#anchortext-1)
    `);

  });

  it("should render the displayName if available", () => {

    const ctx = createRenderContext(BuiltInRenderers.Markdown);

    const anchor = registerAnchor(ctx, "AnchorText", 1 as SymbolId);
    const anchorNode = createAnchorNode(anchor.name, anchor.ids[0], "AnchorDisplayName");

    expect(renderAnchorNode(ctx, anchorNode)).toBe(md`
      [AnchorDisplayName](#anchortext)
    `);

  });

});
