import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Accessor, () => {

  {

    const testFileContent = ts`
      export class Class {
        get value(): string { return ""; }
        set value(value: string) {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);
    const accessor = getEntity(model, exportedClass.accessors[0], EntityKind.Accessor);

    it("should combine a getter and a setter with the same name into one accessor", () => {
      expect(exportedClass.accessors).toHaveLength(1);
      expect(accessor.name).toBe("value");
    });

    it("should give each part only its own signature", () => {
      expect(accessor.getter?.kind).toBe(EntityKind.Getter);
      expect(accessor.getter?.signatures).toHaveLength(1);
      expect(accessor.getter?.signatures[0].kind).toBe(EntityKind.GetterSignature);
      expect(accessor.setter?.kind).toBe(EntityKind.Setter);
      expect(accessor.setter?.signatures).toHaveLength(1);
      expect(accessor.setter?.signatures[0].kind).toBe(EntityKind.SetterSignature);
    });

  }

  {

    const testFileContent = ts`
      export class Class {
        accessor value: string = "";
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should treat auto-accessors as properties", () => {
      expect(exportedClass.accessors).toHaveLength(0);
      expect(exportedClass.properties).toHaveLength(1);
      expect(getEntity(model, exportedClass.properties[0], EntityKind.Property).modifiers).toContain("accessor");
    });

  }

  {

    const testFileContent = ts`
      export type Type = {
        get value(): string;
        set value(value: string);
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should combine the getter and setter of an object type into one accessor", () => {
      assert(typeAlias.type.kind === TypeKind.TypeLiteral);
      expect(typeAlias.type.accessors).toHaveLength(1);
      const accessor = getEntity(model, typeAlias.type.accessors[0], EntityKind.Accessor);
      expect(accessor.getter?.signatures).toHaveLength(1);
      expect(accessor.setter?.signatures).toHaveLength(1);
    });

  }

});
