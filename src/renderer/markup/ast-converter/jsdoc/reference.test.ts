import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocKind } from "unwritten:interpreter/enums/jsdoc";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertJSDocReference } from "unwritten:renderer/markup/ast-converter/jsdoc/reference";
import { isAnchorNode } from "unwritten:renderer/markup/typeguards/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocKind.Reference, () => {

  {

    const testFileContent = ts`
      /**
       * {@link Test}
       * @see Test
       */
      export type Test = true;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    assert(typeAliasEntity.description);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    it("should render references in a link correctly", () => {

      assert(typeAliasEntity.description?.[1].kind === JSDocKind.Link);
      assert(typeAliasEntity.description[1].reference);

      const convertedReference = convertJSDocReference(ctx, typeAliasEntity.description[1].reference);
      assert(isAnchorNode(convertedReference));
      expect(convertedReference.id).toBe(typeAliasEntity.symbolId);
      expect(convertedReference.displayName).toBe("Test");

    });

    it("should render references in a see tag correctly", () => {

      assert(typeAliasEntity.see?.[0].kind === JSDocKind.See);
      assert(typeAliasEntity.see[0].reference);

      const convertedReference = convertJSDocReference(ctx, typeAliasEntity.see[0].reference);
      assert(isAnchorNode(convertedReference));
      expect(convertedReference.id).toBe(typeAliasEntity.symbolId);
      expect(convertedReference.displayName).toBe("Test");

    });

  }

});
