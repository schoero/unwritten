import { expect, it } from "vitest";

import { createSourceFileEntity } from "unwritten:interpreter/ast/entities/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", "Categories", () => {

  const testFileContent = ts`
    export function first(): void {}
    export function second(): void {}
    export enum Color { Red, Green }
    export interface Options { name: string; }
  `;

  const { ctx: compilerContext, fileSymbols } = compile(testFileContent);
  const sourceFileEntities = fileSymbols.map(fileSymbol => createSourceFileEntity(compilerContext, fileSymbol));

  const ctx = createRenderContext(BuiltInRenderers.Markdown);
  const [content] = Object.values(ctx.renderer.render(ctx, sourceFileEntities));
  const lines = content.split("\n");

  it("should create one table of contents category per entity kind", () => {
    const tableOfContents = lines.slice(0, lines.findIndex(line => line.startsWith("## ")));
    const categories = tableOfContents.filter(line => line.match(/^- \w/));
    expect(categories).toStrictEqual(["- Functions", "- Enum", "- Interface"]);
  });

  it("should create one documentation section per entity kind", () => {
    const sections = lines.filter(line => line.match(/^## /));
    expect(sections).toStrictEqual(["## Functions", "## Enum", "## Interface"]);
  });

  it("should list each entity under the category of its kind", () => {
    const entries = lines.filter(line => line.match(/^### /));
    expect(entries).toStrictEqual(["### first()", "### second()", "### Color", "### Options"]);
  });

});
