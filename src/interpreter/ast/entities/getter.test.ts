import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Getter, () => {

  {

    const testFileContent = ts`
      export class Class {
        /**
         * Getter description
         * @example Getter example
         */
        get getter() { return "test"; }
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    const accessor = getEntity(model, exportedClass.accessors[0], EntityKind.Accessor);
    const getter = accessor.getter!;

    it("should be able to parse a getter", () => {
      expect(exportedClass.kind).toBe(EntityKind.Class);
      expect(exportedClass.accessors).toHaveLength(1);
      expect(accessor.getter).toBeDefined();
      expect(accessor.setter).toBeUndefined();
    });

    it("should have a matching kind", () => {
      expect(getter.kind).toBe(EntityKind.Getter);
    });

    it("should have a matching name", () => {
      expect(getter.name).toBe("getter");
    });

    it("should have one signature", () => {
      expect(getter.signatures).toHaveLength(1);
    });

    it("should have a matching description", () => {
      expect(getter.signatures[0].description).toHaveLength(1);
      const [description] = getter.signatures[0].description!;
      assert(isJSDocText(description));
      expect(description.text).toBe("Getter description");
    });

    it("should have a matching example", () => {
      expect(getter.signatures[0].example).toHaveLength(1);
      const [example] = getter.signatures[0].example![0].content;
      assert(isJSDocText(example));
      expect(example.text).toBe("Getter example");
    });

  }

});
