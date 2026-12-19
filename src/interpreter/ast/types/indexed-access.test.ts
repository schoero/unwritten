import { describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.IndexedAccess, () => {

  describe("referencing a property in an interface", () => {

    const testFileContent = ts`
      interface Interface {
        prop: string;
      }
      export type IndexedAccess = Interface["prop"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it("should have a matching object type", () => {
      assert(indexedAccessType.objectType.kind === TypeKind.TypeReference);
      const objectType = resolveType(model, indexedAccessType.objectType);
      assert(objectType.kind === TypeKind.Interface);
      expect(objectType.properties).toHaveLength(1);
      expect(getEntity(model, objectType.properties[0], EntityKind.Property).name).toBe("prop");
    });

    it("should have a matching index type", () => {
      expect(indexedAccessType.indexType.kind).toBe(TypeKind.StringLiteral);
    });

    it("should return the type of the property", () => {
      expect(indexedAccessType.type?.kind).toBe(TypeKind.String);
    });

  });

  describe("referencing a property in an anonymous type literal", () => {

    const testFileContent = ts`
      export type IndexedAccess = {
        prop: string;
      }["prop"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it("should have a matching object type", () => {
      assert(indexedAccessType.objectType.kind === TypeKind.TypeLiteral);
      expect(indexedAccessType.objectType.properties).toHaveLength(1);
      expect(getEntity(model, indexedAccessType.objectType.properties[0], EntityKind.Property).name).toBe("prop");
    });

    it("should have a matching index type", () => {
      expect(indexedAccessType.indexType.kind).toBe(TypeKind.StringLiteral);
    });

    it("should return the type of the property", () => {
      expect(indexedAccessType.type?.kind).toBe(TypeKind.String);
    });

  });

  describe("referencing a property that references another type", () => {

    const testFileContent = ts`
      type Test = string
      interface Interface {
        prop: Test;
      }
      export type IndexedAccess = Interface["prop"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it.todo("should return the declared type and not the resolved type", () => {
      assert(indexedAccessType.type?.kind === TypeKind.TypeReference);
      expect(resolveType(model, indexedAccessType.type).kind).toBe(TypeKind.String);
    });

    it("does actually return the resolved type", () => {
      // TODO: TypeScript does resolve the type here, but ideally I would want the declared type from the typeNode.
      expect(indexedAccessType.type?.kind).toBe(TypeKind.String);
    });

  });

  describe("referencing a property that references a type parameter", () => {

    const testFileContent = ts`
      interface Interface<T> {
        prop: T;
      }
      export type IndexedAccess = Interface<string>["prop"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it.todo("should return the declared type and not the resolved type", () => {
      assert(indexedAccessType.type?.kind === TypeKind.TypeReference);
      expect(resolveType(model, indexedAccessType.type).kind).toBe(TypeKind.String);
    });

    it("does actually return the resolved type", () => {
      // TODO: TypeScript does resolve the type here, but ideally I would want the declared type from the typeNode.
      expect(indexedAccessType.type?.kind).toBe(TypeKind.String);
    });

  });

  describe("using an union type of string literals as an index type", () => {

    const testFileContent = ts`
      interface Interface {
        prop1: "prop1";
        prop2: "prop2";
      }
      export type IndexedAccess = Interface["prop1" | "prop2"];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it("should handle union types as an index properly", () => {
      const unionType = resolveType(model, indexedAccessType.type!);
      assert(unionType.kind === TypeKind.Union);
      expect(unionType.types[0]?.kind).toBe(TypeKind.StringLiteral);
      expect(unionType.types[1]?.kind).toBe(TypeKind.StringLiteral);
    });

  });

  describe("using a type reference to an union type of string literals as an index type", () => {

    const testFileContent = ts`
      type IndexType = "prop1" | "prop2";
      interface Interface {
        prop1: "prop1";
        prop2: "prop2";
      }
      export type IndexedAccess = Interface[IndexType];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it("should should handle a type reference as an index properly", () => {
      const unionType = resolveType(model, indexedAccessType.type!);
      assert(unionType.kind === TypeKind.Union);
      expect(unionType.types[0]?.kind).toBe(TypeKind.StringLiteral);
      expect(unionType.types[1]?.kind).toBe(TypeKind.StringLiteral);
    });

  });

  describe("using an indexed access type as the body of a type alias", () => {

    const testFileContent = ts`
      interface Interface {
        prop1: string;
        prop2: number;
      }
      export type IndexedAccess = Interface[keyof Interface];
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccess")!;
    const indexedAccessTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    const indexedAccessType = indexedAccessTypeAlias.type;

    assert(indexedAccessType.kind === TypeKind.IndexedAccess);

    it("should not refer to the type alias it is the body of", () => {
      expect(indexedAccessType.type?.kind).toBe(TypeKind.AnonymousTypeReference);
      expect(resolveType(model, indexedAccessType.type!).kind).toBe(TypeKind.Union);
    });

  });

});
