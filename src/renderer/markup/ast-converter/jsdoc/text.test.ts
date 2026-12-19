import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocKind } from "unwritten:interpreter/enums/jsdoc";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertJSDocNodes } from "unwritten:renderer/markup/ast-converter/shared/jsdoc";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocKind.Text, () => {

  {

    const testFileContent = ts`
      /**
       * Line 1
       * Line 2
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);


    it("should contain a jsdoc text in the description", () => {
      assert(typeAliasEntity.description);
      assert(typeAliasEntity.description.length === 1);
      expect(typeAliasEntity.description[0].kind).toBe(JSDocKind.Text);
    });

    it("should render to the correct text", () => {
      const [convertedText] = convertJSDocNodes(ctx, typeAliasEntity.description!);
      expect(convertedText).toBe("Line 1\nLine 2");
    });

  }

});
