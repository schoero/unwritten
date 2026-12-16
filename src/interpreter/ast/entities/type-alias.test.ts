import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.TypeAlias, () => {

  {

    const testFileContent = ts`
      export type TypeAlias = string;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse a type alias", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
    });

  }

  {

    const testFileContent = ts`
      /**
       * Type alias description 
       * @example Type alias example
       */
      export type TypeAlias = string;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have a matching kind", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
    });

    it("should have a matching name", () => {
      expect(exportedTypeAlias.name).toBe("TypeAlias");
    });

    it("should have a matching id", () => {
      expect(exportedTypeAlias.symbolId).toBe(getSymbolId(ctx, symbol));
    });

    it("should have a matching description", () => {
      expect(exportedTypeAlias.description).toHaveLength(1);
      {
        const jsdocText = exportedTypeAlias.description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Type alias description");
      }
    });

    it("should have a matching example", () => {
      expect(exportedTypeAlias.example).toHaveLength(1);
      {
        const jsdocText = exportedTypeAlias.example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Type alias example");
      }
    });

    it("should have a matching type", () => {
      expect(exportedTypeAlias.type.kind).toBe(TypeKind.String);
    });

    it("should have a matching position", () => {
      expect(exportedTypeAlias.position).toStrictEqual({
        column: 0,
        file: "/index.ts",
        line: 5
      });
    });

  }

  {

    const testFileContent = ts`
      export type GenericTypeAlias<T> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "GenericTypeAlias")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse type parameters", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedTypeAlias.typeParameters).toHaveLength(1);
    });

    it("should have a matching type", () => {
      expect(exportedTypeAlias.type).toBeDefined();
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, exportedTypeAlias.type).kind).toBe(TypeKind.TypeParameter);
    });

  }

  {

    const testFileContent = ts`
      export type Generic<T extends string> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Generic")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have a type parameter", () => {
      expect(exportedTypeAlias.typeParameters).toBeDefined();
      expect(exportedTypeAlias.typeParameters).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      type Generic<T extends string> = T;
      export type Resolved = Generic<"hello">;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Resolved")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should resolve instantiated types", () => {
      const resolvedType = resolveType(model, exportedTypeAlias.type);
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      assert(resolvedType !== undefined);
      assert(resolvedType.kind === TypeKind.StringLiteral);
      expect(resolvedType.value).toBe("hello");
    });

  }

  {

    const testFileContent = ts`
      export type UpperCasedType = Uppercase<"hello">;
      export type PartialType = Partial<{
        prop: "test";
      }>;
      export type ReadonlyType = Readonly<{
        prop: "test";
      }>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const uppercaseSymbol = exportedSymbols.find(s => s.name === "UpperCasedType")!;
    const exportedUppercaseTypeAlias = getEntity(model, getSymbolId(ctx, uppercaseSymbol), EntityKind.TypeAlias);

    const partialTypeSymbol = exportedSymbols.find(s => s.name === "PartialType")!;
    const exportedPartialTypeAlias = getEntity(model, getSymbolId(ctx, partialTypeSymbol), EntityKind.TypeAlias);

    const readonlyTypeSymbol = exportedSymbols.find(s => s.name === "ReadonlyType")!;
    const exportedReadonlyTypeAlias = getEntity(model, getSymbolId(ctx, readonlyTypeSymbol), EntityKind.TypeAlias);

    it("should support typescript utility types", () => {
      const resolvedType = resolveType(model, exportedUppercaseTypeAlias.type);
      const resolvedType2 = resolveType(model, exportedPartialTypeAlias.type);
      assert(exportedUppercaseTypeAlias.type.kind === TypeKind.TypeReference);
      assert(resolvedType.kind === TypeKind.StringLiteral);
      expect(resolvedType.value).toBe("HELLO");

      assert(exportedPartialTypeAlias.type.kind === TypeKind.TypeReference);
      assert(resolvedType2.kind === TypeKind.TypeLiteral);
      expect(getEntity(model, resolvedType2.properties[0], EntityKind.Property).optional).toBe(true);
    });

    // Readonly is currently not supported by the typescript compiler api
    // https://github.com/microsoft/TypeScript/issues/31296
    it.fails("should support readonly mapped type utilities", () => {
      const resolvedType = resolveType(model, exportedReadonlyTypeAlias.type);
      assert(exportedReadonlyTypeAlias.type.kind === TypeKind.TypeReference);
      assert(resolvedType.kind === TypeKind.Object);
      expect(getEntity(model, resolvedType.properties[0], EntityKind.Property).modifiers).toContain("readonly");
    });

  }

});
