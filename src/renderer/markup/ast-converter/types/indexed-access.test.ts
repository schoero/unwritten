import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { renderNode } from "unwritten:renderer/index";
import { convertType } from "unwritten:renderer/markup/ast-converter/shared/type";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", TypeKind.IndexedAccess, () => {

  {

    const testFileContent = ts`
      type Prop = string;
      type Type = { prop: Prop; };
      export type IndexedAccessType = Type["prop"];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccessType")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const { inlineType, multilineType } = convertType(ctx, type);

    it("should render the resulting type", () => {
      expect(inlineType).toBe("string");
    });

  }

  {

    const testFileContent = ts`
      type Optional<T> = { [K in keyof T]?: T[K]; };
      export interface Options {
        nested: Optional<{ prop: string; }>;
      }
    `;

    const { model } = compile(testFileContent);

    it("should render an unresolvable indexed access of a non-exported type", () => {

      const markdownContext = createRenderContext(BuiltInRenderers.Markdown, model);
      const htmlContext = createRenderContext(BuiltInRenderers.HTML, model);

      const [markdown] = Object.values(markdownContext.renderer.render(markdownContext, model));
      const [html] = Object.values(htmlContext.renderer.render(htmlContext, model));

      expect(markdown).toContain("value type T\\[K\\] optional");
      expect(html).toContain("value type <a href=\"#t\">T</a>[K] optional");

    });

  }

  {

    const testFileContent = ts`
      export type Values<T> = T[keyof T];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Values")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);

    const { inlineType, multilineType } = convertType(ctx, typeAliasEntity.type);

    it("should render the object and the index type if there is no resulting type", () => {
      expect(renderNode(ctx, inlineType)).toBe("T\\[keyof T\\]");
      expect(multilineType).toBeUndefined();
    });

  }

  {

    const testFileContent = ts`
      type Named<A, B> = A | B;
      export type Union<A, B, Key extends keyof (A | B)> = (A | B)[Key];
      export type Reference<A, B, Key extends keyof Named<A, B>> = Named<A, B>[Key];
      export type Nested<A, B, Key extends keyof (A | B), NestedKey extends keyof (A | B)[Key]> = (A | B)[Key][NestedKey];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);

    const renderInlineType = (name: string) => {
      const symbol = exportedSymbols.find(s => s.name === name)!;
      const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
      return renderNode(ctx, convertType(ctx, typeAliasEntity.type).inlineType);
    };

    it("should only wrap the object type in parentheses if its union members are rendered", () => {
      expect(renderInlineType("Union")).toBe("(A | B)\\[Key\\]");
      expect(renderInlineType("Reference")).toBe("Named<A, B>\\[Key\\]");
      expect(renderInlineType("Nested")).toBe("(A | B)\\[Key\\]\\[NestedKey\\]");
    });

  }

});
