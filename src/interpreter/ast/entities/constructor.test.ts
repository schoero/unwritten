import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { isTypeReferenceType } from "unwritten:typeguards/types";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Getter, () => {

  {

    const testFileContent = ts`
      export class Class {
        /**
         * Constructor description
         * @example Constructor example
         */
        constructor() {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should have a constructor", () => {
      expect(exportedClass.ctor).toBeDefined();
    });

    it("should have only one signature", () => {
      expect(getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures).toHaveLength(1);
    });


    it("should have a matching description", () => {
      expect(getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures[0].description).toHaveLength(1);
      {
        const jsdocText = getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures[0].description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Constructor description");
      }
    });

    it("should have a matching example", () => {
      expect(getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures[0].example).toHaveLength(1);
      {
        const jsdocText = getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures[0].example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Constructor example");
      }
    });

    it("should return the instance type of the class", () => {
      const { returnType } = getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures[0];
      assert(isTypeReferenceType(returnType));
      expect(returnType.target).toBe(exportedClass.symbolId);
      expect(returnType.typeId).toBe(exportedClass.typeId);
    });

  }

  {

    const testFileContent = ts`
      export class Class {
        constructor(a: string);
        constructor(a: string, b:string);
        constructor(a: string, b?: string) {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should support multiple signatures", () => {
      expect(getEntity(model, exportedClass.ctor!, EntityKind.Constructor).signatures).toHaveLength(2);
    });

  }

});
