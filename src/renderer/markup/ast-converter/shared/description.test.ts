import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { JSDocTagNames } from "unwritten:interpreter/enums/jsdoc";
import { convertDescriptionForDocumentation } from "unwritten:renderer:markup/ast-converter/shared/description";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", JSDocTagNames.Description, () => {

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

  assert(typeAliasEntity.description);

  const convertedDescription = convertDescriptionForDocumentation(
    ctx,
    typeAliasEntity.description
  );

  assert(convertedDescription);

  const {
    children,
    title
  } = convertedDescription;

  it("should have a matching title", () => {
    expect(title).toBe("Description");
  });

  it("should have a matching description", () => {
    expect(children[0].children[0]).toBe("Line 1\nLine 2");
  });

});
