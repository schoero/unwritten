import { assert, describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.Array, () => {


  {

    const testFileContent = ts`
      export type ArrayType = string[];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ArrayType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse an array type declared using the native syntax", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
      expect(exportedTypeAlias.type.kind).toBe(TypeKind.Array);
    });

  }

  {

    const testFileContent = ts`
      export type ArrayType = Array<string>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ArrayType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should create a type reference for the generic syntax", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedTypeAlias.type.typeArguments).toHaveLength(1);
      expect(exportedTypeAlias.type.typeArguments![0].kind).toBe(TypeKind.String);
    });

  }

  {

    const testFileContent = ts`
      export const array = ["a", "b"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "array")!;
    const exportedVariable = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Variable);

    it("should be able to parse an array type that was created using the square bracket notation", () => {
      expect(exportedVariable.kind).toBe(EntityKind.Variable);
      expect(resolveType(model, exportedVariable.type).kind).toBe(TypeKind.Array);
    });

  }

  {

    const testFileContent = ts`
      export const array = new Array("a", "b")
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "array")!;
    const exportedVariable = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Variable);

    it("should be able to parse an array type that was created using the Array constructor", () => {
      expect(exportedVariable.kind).toBe(EntityKind.Variable);
      expect(resolveType(model, exportedVariable.type).kind).toBe(TypeKind.Array);
    });

  }

  describe("array types", () => {

    const testFileContent = ts`
      type Resolved<T extends string> = T;
      export interface Test {
        native: Resolved<"test">[];
        generic: Array<Resolved<"test">>;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedVariable = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    const properties = getEntities(model, exportedVariable.properties, EntityKind.Property);
    const native = properties.find(property => property.name === "native")!.type;
    const generic = properties.find(property => property.name === "generic")!.type;

    it("should resolve instantiated types in native arrays", () => {
      assert(native.kind === TypeKind.Array);
      assert(native.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, native.type).kind).toBe(TypeKind.StringLiteral);
    });

    it("should resolve instantiated types in generic arrays", () => {
      assert(generic.kind === TypeKind.TypeReference);
      assert(generic.typeArguments?.[0]?.kind === TypeKind.TypeReference);
      expect(resolveType(model, generic.typeArguments[0]).kind).toBe(TypeKind.StringLiteral);
    });

  });

});
