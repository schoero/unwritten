import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Method, () => {

  {

    const testFileContent = ts`
      export class Class { 
        /** Method description 
         * @example Method example
         */
        method() {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should be able to parse a method", () => {
      expect(exportedClass.kind).toBe(EntityKind.Class);
      expect(exportedClass.methods).toBeDefined();
      expect(exportedClass.methods).toHaveLength(1);
    });

    it("should have a matching kind", () => {
      expect(getEntity(model, exportedClass.methods[0], EntityKind.Method).kind).toBe(EntityKind.Method);
    });

    it("should have a matching name", () => {
      expect(getEntity(model, exportedClass.methods[0], EntityKind.Method).name).toBe("method");
    });

    it("should have one signature", () => {
      expect(getEntity(model, exportedClass.methods[0], EntityKind.Method).signatures).toHaveLength(1);
    });


    it("should have a matching description", () => {
      expect(getEntity(model, exportedClass.methods[0], EntityKind.Method).signatures[0].description).toHaveLength(1);
      {
        const jsdocText = getEntity(model, exportedClass.methods[0], EntityKind.Method).signatures[0].description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Method description");
      }
    });

    it("should have a matching example", () => {
      expect(getEntity(model, exportedClass.methods[0], EntityKind.Method).signatures[0].example).toHaveLength(1);
      {
        const jsdocText = getEntity(model, exportedClass.methods[0], EntityKind.Method).signatures[0].example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Method example");
      }
    });

  }

});
