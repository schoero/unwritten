import { afterEach, assert, expect, it, vi } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { logger } from "unwritten:platform/logger/node";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, getStoredType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", "Symbol", () => {

  afterEach(() => {
    vi.restoreAllMocks();
  });

  {

    const testFileContent = ts`
      import { Missing } from "missing";
      export interface Interface {
        prop: Missing;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const [{ type }] = getEntities(model, exportedInterface.properties, EntityKind.Property);

    it("should not create an entity for an import that can not be resolved", () => {
      expect(Object.values(model.entities).map(entity => entity.name)).not.toContain("unknown");
    });

    it("should keep the written name of an import that can not be resolved", () => {
      assert(type.kind === TypeKind.TypeReference);
      expect(type.name).toBe("Missing");
      expect(type.target).toBeUndefined();
      expect(getStoredType(model, type.typeId).kind).toBe(TypeKind.Unresolved);
    });

  }

  {

    const testFileContent = ts`
      import { Missing } from "missing";
      export { Missing };
      export const value = "value";
    `;

    it("should warn about an export that can not be resolved and skip it", () => {

      const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});

      const { ctx, fileSymbol, model } = compile(testFileContent);
      const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

      expect(sourceFile.exports.map(exportRecord => exportRecord.name)).toStrictEqual(["value"]);
      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/the export "Missing" at .*index\.ts:2:\d+ can not be interpreted/));

    });

  }

  {

    const testFileContent = ts`
      export * as missing from "missing";
      export const value = "value";
    `;

    it("should warn about a namespace export of a module that can not be resolved and skip it", () => {

      const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});

      const { ctx, fileSymbol, model } = compile(testFileContent);
      const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

      expect(sourceFile.exports.map(exportRecord => exportRecord.name)).toStrictEqual(["value"]);
      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/the export "missing" at .*index\.ts:1:\d+ can not be interpreted/));

    });

  }

  {

    const testFileContent = ts`
      export type Mapped = { [Key in "a" | "b"]: Key; };
    `;

    const { model } = compile(testFileContent);

    it("should still interpret the members of mapped types", () => {
      const properties = Object.values(model.entities).filter(entity => entity.kind === EntityKind.Property);
      expect(properties.map(property => property.name).sort()).toStrictEqual(["a", "b"]);
    });

  }

});
