import { describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocKind } from "unwritten:interpreter/enums/jsdoc";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertJSDocSeeTag } from "unwritten:renderer/markup/ast-converter/jsdoc/see";
import { isAnchorNode } from "unwritten:renderer/markup/typeguards/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocKind.See, () => {

  describe("link to a symbol", () => {

    const testFileContent = ts`
      /**
       * before @see Test line 1
       * line 2
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    assert(exportedTypeAlias.see);

    const convertedSeeTag = convertJSDocSeeTag(ctx, exportedTypeAlias.see[0]);

    assert(Array.isArray(convertedSeeTag));

    it("should render the reference correctly", () => {
      expect(isAnchorNode(convertedSeeTag[0])).toBe(true);
    });

    it("should render the see tag description correctly", () => {
      expect(convertedSeeTag[2]).toBe("line 1\nline 2");
    });

    it("should throw away the text before the see tag", () => {
      expect(convertedSeeTag).toHaveLength(3);
    });

  });

});
