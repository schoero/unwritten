import { expect, it } from "vitest";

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

  const { model } = compile(testFileContent);

  const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
  const [content] = Object.values(ctx.renderer.render(ctx, model));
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


scope("MarkupRenderer", "Exports", () => {

  function renderMarkdown(code: string) {
    const { model } = compile(code);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
    return Object.values(ctx.renderer.render(ctx, model));
  }

  function renderHTML(code: string) {
    const { model } = compile(code);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);
    return Object.values(ctx.renderer.render(ctx, model));
  }

  {

    const testFileContent = ts`
      function impl(): void {}
      export { impl as renamed };
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should document renamed exports under their exported name", () => {
      expect(content).toContain("### renamed()");
      expect(content).not.toContain("impl");
    });

  }

  {

    const testFileContent = ts`
      export const x = "x";
      export * as self from "./index";
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should not document a namespace inside of itself", () => {
      const lines = content.split("\n");
      expect(lines.filter(line => line.startsWith("#### self."))).toStrictEqual(["#### self.x"]);
    });

  }

  {

    const testFileContent = ts`
      export class Base<T> {
        public value: T;
      }
      export class Derived extends Base<number> {}
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render inherited members with the type arguments of the heritage clause", () => {
      const lines = content.split("\n");
      const derivedValue = lines.findIndex(line => line === "#### Derived.value");
      const type = lines.findIndex((line, index) => index > derivedValue && line.startsWith("##### Type"));
      expect(lines[type + 2].trim()).toBe("number");
    });

  }

  {

    const testFileContent = ts`
      class Base {
        baseMethod(): void {}
      }
      export class Derived extends Base {}
      export function getBase(): Base {
        return new Base();
      }
    `;

    const [markdown] = renderMarkdown(testFileContent);
    const [html] = renderHTML(testFileContent);

    it("should link inherited members in the table of contents to the section of their own class", () => {
      expect(markdown).toContain("[baseMethod()](#derivedbasemethod)");
      expect(markdown).toContain("[baseMethod()](#basebasemethod)");
      expect(html).toContain("<a href=\"#derivedbasemethod\">baseMethod()</a>");
      expect(html).toContain("<a href=\"#basebasemethod\">baseMethod()</a>");
    });

    it("should give inherited members a unique id in each class", () => {
      expect(html).toContain("<h4 id=\"derivedbasemethod\">Derived.baseMethod()</h4>");
      expect(html).toContain("<h4 id=\"basebasemethod\">Base.baseMethod()</h4>");
    });

  }

  {

    const length = 1000;

    const interfaces = Array.from({ length }, (_, index) => `export interface Link${index} { next: Link${index + 1}; }`).join("\n");

    const testFileContent = ts`
      ${interfaces}
      export interface Link${length} { value: string; }
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render long chains of references", () => {
      expect(content).toContain(`- next [Link${length}](#link${length})`);
    });

  }

});
