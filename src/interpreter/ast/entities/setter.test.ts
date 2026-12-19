import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Setter, () => {

  {

    const testFileContent = ts`
      export class Class {
        /**
         * Setter description
         * @example Setter example
         */
        set setter(value: string) {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    const accessor = getEntity(model, exportedClass.accessors[0], EntityKind.Accessor);
    const setter = accessor.setter!;

    it("should be able to parse a setter", () => {
      expect(exportedClass.kind).toBe(EntityKind.Class);
      expect(exportedClass.accessors).toHaveLength(1);
      expect(accessor.setter).toBeDefined();
      expect(accessor.getter).toBeUndefined();
    });

    it("should have a matching kind", () => {
      expect(setter.kind).toBe(EntityKind.Setter);
    });

    it("should have a matching name", () => {
      expect(setter.name).toBe("setter");
    });

    it("should have one signature", () => {
      expect(setter.signatures).toHaveLength(1);
    });

    it("should have a matching description", () => {
      expect(setter.signatures[0].description).toHaveLength(1);
      const [description] = setter.signatures[0].description!;
      assert(isJSDocText(description));
      expect(description.text).toBe("Setter description");
    });

    it("should have a matching example", () => {
      expect(setter.signatures[0].example).toHaveLength(1);
      const [example] = setter.signatures[0].example![0].content;
      assert(isJSDocText(example));
      expect(example.text).toBe("Setter example");
    });

  }

});
