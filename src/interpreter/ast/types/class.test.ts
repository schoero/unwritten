import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.Class, () => {

  {

    const testFileContent = ts`
      class Class {
      }
      export type ClassType = InstanceType<typeof Class>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ClassType")!;
    const exportedClassType = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse a class type", () => {
      const resolvedType = resolveType(model, exportedClassType.type);
      assert(exportedClassType.type.kind === TypeKind.TypeReference);
      expect(resolvedType.kind).toBe(TypeKind.Class);
    });

  }

  {

    const testFileContent = ts`
      class Class {
        public property: string = "test";
      }
      export type ClassType = InstanceType<typeof Class>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ClassType")!;
    const exportedClassType = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have one property", () => {
      const resolvedType = resolveType(model, exportedClassType.type);
      assert(exportedClassType.type.kind === TypeKind.TypeReference);
      assert(resolvedType.kind === TypeKind.Class);
      expect(resolvedType.properties).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      class Class {
        /**
         * Event description
         * @eventProperty
         */
        event;
      }
      export type ClassType = InstanceType<typeof Class>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ClassType")!;
    const exportedClassType = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have one property", () => {
      const resolvedType = resolveType(model, exportedClassType.type);
      assert(exportedClassType.type.kind === TypeKind.TypeReference);
      assert(resolvedType.kind === TypeKind.Class);

      expect(resolvedType.events).toBeDefined();
      expect(resolvedType.events).toHaveLength(1);
      expect(getEntity(model, resolvedType.events[0], EntityKind.Property).name).toBe("event");

      {
        const jsdocText = getEntity(model, resolvedType.events[0], EntityKind.Property).description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Event description");
      }

      expect(resolvedType.properties).toHaveLength(0);
    });

  }

});
