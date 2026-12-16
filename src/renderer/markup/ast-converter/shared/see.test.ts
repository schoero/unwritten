import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocTagNames } from "unwritten:interpreter/enums/jsdoc";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertSeeTagsForDocumentation } from "unwritten:renderer/markup/ast-converter/shared/see";
import { isAnchorNode } from "unwritten:renderer/markup/typeguards/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocTagNames.See, () => {

  {

    const testFileContent = ts`
      /**
       * @see Test Line 1
       * Line 2
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    assert(typeAliasEntity.see);

    const convertedSeeTag = convertSeeTagsForDocumentation(
      ctx,
      typeAliasEntity.see
    );

    assert(convertedSeeTag);

    const {
      children,
      title
    } = convertedSeeTag;


    it("should have a matching title", () => {
      expect(title).toBe("See also");
    });

    it("should have a matching link", () => {
      assert(Array.isArray(children[0].children[0]));
      assert(isAnchorNode(children[0].children[0][0]));
      expect(children[0].children[0][0].name).toBe("Test");
    });

    it("should have a matching description", () => {
      assert(Array.isArray(children[0].children[0]));
      expect(children[0].children[0][2]).toBe("Line 1\nLine 2");
    });

  }

  {

    const testFileContent = ts`
      /**
       * @see Test Line 1
       * Line 2
       * @see Test Line 3
       * Line 4
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    assert(typeAliasEntity.see);

    const convertedSeeTag = convertSeeTagsForDocumentation(
      ctx,
      typeAliasEntity.see
    );

    assert(convertedSeeTag);

    const {
      children,
      title
    } = convertedSeeTag;

    it("should have a matching title", () => {
      expect(title).toBe("See also");
    });

    it("should have matching links", () => {
      assert(Array.isArray(children[0].children[0]));
      assert(isAnchorNode(children[0].children[0][0]));
      expect(children[0].children[0][0].name).toBe("Test");

      assert(Array.isArray(children[0].children[1]));
      assert(isAnchorNode(children[0].children[1][0]));
      expect(children[0].children[1][0].name).toBe("Test");
    });

    it("should have a matching description", () => {
      expect(children[0].children).toHaveLength(2);

      assert(Array.isArray(children[0].children[0]));
      expect(children[0].children[0][2]).toBe("Line 1\nLine 2");
      assert(Array.isArray(children[0].children[1]));
      expect(children[0].children[1][2]).toBe("Line 3\nLine 4");
    });

  }

});
