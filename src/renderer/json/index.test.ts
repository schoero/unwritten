import { expect, it } from "vitest";

import { EntityKind } from "unwritten:interpreter/enums/entity";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { JSON_OUTPUT_VERSION } from "unwritten:renderer/json/index";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { ts } from "unwritten:utils/template";


scope("JSONRenderer", "JSON", () => {

  {

    const testFileContent = ts`
      export function add(a: number, b: number): number {
        return a + b;
      }
    `;

    const { model } = compile(testFileContent);

    const ctx = createRenderContext(BuiltInRenderers.JSON, model);
    const renderedOutput = ctx.renderer.render(ctx, model);
    const json = JSON.parse(Object.values(renderedOutput)[0]);

    it("should render the format version and the entry file", () => {
      expect(json.version).toBe(JSON_OUTPUT_VERSION);
      expect(json.entities[json.sourceFile].kind).toBe(EntityKind.SourceFile);
    });

    it("should reference exported entities by id", () => {
      const [exportRecord] = json.entities[json.sourceFile].exports;
      expect(exportRecord.name).toBe("add");
      expect(json.entities[exportRecord.symbolId].kind).toBe(EntityKind.Function);
    });

  }

  {

    const depth = 20;

    const interfaces = Array.from({ length: depth }, (_, index) => ts`
      interface Level${index} { first: Level${index + 1}; second: Level${index + 1}; }
    `).join("\n");

    const testFileContent = ts`
      ${interfaces}
      interface Level${depth} { value: string; }
      export type Root = Level0;
    `;

    const { model } = compile(testFileContent);

    const ctx = createRenderContext(BuiltInRenderers.JSON, model);
    const renderedOutput = ctx.renderer.render(ctx, model);
    const content = Object.values(renderedOutput)[0];

    it("should grow linearly with types that are referenced more than once", () => {
      expect(content.length).toBeLessThan(100_000);
    });

  }

});
