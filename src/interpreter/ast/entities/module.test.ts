import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Module, () => {

  const testFileContent = ts`
    /**
     * Module description
     * @example Module example
     * @deprecated
     * @beta
     */
    export module TestModule {
      export type TestType = string;
    }
  `;

  const { ctx, exportedSymbols, model } = compile(testFileContent);

  const symbol = exportedSymbols.find(s => s.name === "TestModule")!;
  const exportedModule = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Module);

  it("should export a module", () => {
    expect(exportedModule.name).toBe("TestModule");
  });

  it("should have a matching description", () => {
    expect(exportedModule.description).toHaveLength(1);
    {
      const jsdocText = exportedModule.description![0];
      assert(isJSDocText(jsdocText));
      expect(jsdocText.text).toBe("Module description");
    }
  });

  it("should have a matching example", () => {
    expect(exportedModule.example).toHaveLength(1);
    {
      const jsdocText = exportedModule.example![0].content[0];
      assert(isJSDocText(jsdocText));
      expect(jsdocText.text).toBe("Module example");
    }
  });


  it("should be deprecated", () => {
    expect(exportedModule).toHaveProperty("deprecated");
  });

  it("should be beta", () => {
    expect(exportedModule).toHaveProperty("beta");
  });

  it("should have parsed exports", () => {
    expect(exportedModule.exports).toHaveLength(1);
  });

});
