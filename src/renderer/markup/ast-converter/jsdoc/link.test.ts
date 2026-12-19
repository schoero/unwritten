import { describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocKind } from "unwritten:interpreter/enums/jsdoc";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertJSDocLink } from "unwritten:renderer/markup/ast-converter/jsdoc/index";
import { isAnchorNode, isLinkNode } from "unwritten:renderer/markup/typeguards/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocKind.Link, () => {

  describe("link to a website without a label", () => {

    const testFileContent = ts`
      /**
       * before {@link https://unwritten.dev} after
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    it("should render links to urls correctly", () => {
      assert(exportedTypeAlias.description?.[1].kind === JSDocKind.Link);
      const convertedLink = convertJSDocLink(ctx, exportedTypeAlias.description[1]);
      assert(isLinkNode(convertedLink));
      expect(convertedLink.link).toBe("https://unwritten.dev");
      expect(convertedLink.children).toHaveLength(1);
      expect(convertedLink.children[0]).toBe("https://unwritten.dev");
    });

  });

  describe("link to a website with a label", () => {

    const testFileContent = ts`
      /**
       * before {@link https://unwritten.dev|unwritten} after
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    it("should render links to urls with a label correctly", () => {
      assert(exportedTypeAlias.description?.[1].kind === JSDocKind.Link);
      const convertedLink = convertJSDocLink(ctx, exportedTypeAlias.description[1]);
      assert(isLinkNode(convertedLink));
      expect(convertedLink.link).toBe("https://unwritten.dev");
      expect(convertedLink.children).toHaveLength(1);
      expect(convertedLink.children[0]).toBe("unwritten");
    });

  });

  describe("link to anther symbol", () => {

    const testFileContent = ts`
      /**
       * before {@link Test} after
       * before {@link Test|LinkToTest} after
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    assert(exportedTypeAlias.description);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    it("should render links to symbols correctly", () => {
      assert(exportedTypeAlias.description?.[1].kind === JSDocKind.Link);
      const convertedLink = convertJSDocLink(ctx, exportedTypeAlias.description[1]);
      assert(isAnchorNode(convertedLink));
      expect(convertedLink.id).toBe(exportedTypeAlias.symbolId);
      expect(convertedLink.displayName).toBe("Test");
    });

    it("should render named links to symbols correctly", () => {
      assert(exportedTypeAlias.description?.[3].kind === JSDocKind.Link);
      const convertedLink = convertJSDocLink(ctx, exportedTypeAlias.description[3]);
      assert(isAnchorNode(convertedLink));
      expect(convertedLink.id).toBe(exportedTypeAlias.symbolId);
      expect(convertedLink.displayName).toBe("LinkToTest");
    });

  });

});
