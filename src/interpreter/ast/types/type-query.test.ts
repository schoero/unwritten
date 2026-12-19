import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, getStoredType, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.TypeQuery, () => {

  {

    const testFileContent = ts`
      export const test = 7;
      export type TypeQuery = typeof test;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const typeQueryTargetSymbol = exportedSymbols.find(s => s.name === "test")!;
    const typeQueryTarget = getEntity(model, getSymbolId(ctx, typeQueryTargetSymbol), EntityKind.Variable);
    const typeQuerySymbol = exportedSymbols.find(s => s.name === "TypeQuery")!;
    const typeQueryTypeAlias = getEntity(model, getSymbolId(ctx, typeQuerySymbol), EntityKind.TypeAlias);

    it("should be able to parse type queries", () => {
      expect(typeQueryTypeAlias.type.kind).toBe(TypeKind.TypeQuery);
    });

    it("should have a matching name", () => {
      assert(typeQueryTypeAlias.type.kind === TypeKind.TypeQuery);
      expect(typeQueryTypeAlias.type.name).toBe("test");
    });

    it("should have a matching type", () => {
      assert(typeQueryTypeAlias.type.kind === TypeKind.TypeQuery);
      expect(getStoredType(model, typeQueryTypeAlias.type.typeId).kind).toBe(TypeKind.NumberLiteral);
    });

    it("should have a matching target", () => {
      assert(typeQueryTypeAlias.type.kind === TypeKind.TypeQuery);
      expect(typeQueryTypeAlias.type.target).toBeDefined();
      expect(getEntity(model, typeQueryTypeAlias.type.target!).kind).toBe(EntityKind.Variable);
      expect(typeQueryTypeAlias.type.target).toBe(typeQueryTarget.symbolId);
    });

  }

  {

    const testFileContent = ts`
      export const test = "test";
      export type Test = typeof test;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedVariableSymbol = exportedSymbols.find(s => s.name === "test")!;
    const exportedVariableEntity = getEntity(model, getSymbolId(ctx, exportedVariableSymbol), EntityKind.Variable);

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "Test")!;
    const exportedTypeAliasEntity = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    it("should have a matching target", () => {
      assert(exportedTypeAliasEntity.type.kind === TypeKind.TypeQuery);
      expect(exportedTypeAliasEntity.type.target).toBe(exportedVariableEntity.symbolId);
    });

  }

  {

    const testFileContent = ts`
      function test<T extends string>(param: T): void {}
      export type ResolvedTypeQueryType = typeof test<"test">;
      export type DeclaredTypeQueryType = typeof test;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedDeclaredTypeQueryTypeAliasSymbol = exportedSymbols.find(s => s.name === "DeclaredTypeQueryType")!;
    const exportedDeclaredTypeQueryTypeAlias = getEntity(model, getSymbolId(ctx, exportedDeclaredTypeQueryTypeAliasSymbol), EntityKind.TypeAlias);

    const exportedResolvedTypeAliasSymbol = exportedSymbols.find(s => s.name === "ResolvedTypeQueryType")!;
    const exportedResolvedTypeAlias = getEntity(model, getSymbolId(ctx, exportedResolvedTypeAliasSymbol), EntityKind.TypeAlias);


    it("should return the declared type for type queries that are not instantiated", () => {
      assert(exportedDeclaredTypeQueryTypeAlias.type.kind === TypeKind.TypeQuery);
      const functionType = getStoredType(model, exportedDeclaredTypeQueryTypeAlias.type.typeId);
      assert(functionType.kind === TypeKind.Function);
      expect(functionType.signatures[0].parameters).toHaveLength(1);
      const parameter = getEntity(model, functionType.signatures[0].parameters![0], EntityKind.Parameter);
      assert(parameter.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, parameter.type).kind).toBe(TypeKind.TypeParameter);
    });

    it("should return the resolved type for instantiated type queries", () => {
      assert(exportedResolvedTypeAlias.type.kind === TypeKind.TypeQuery);
      const functionType = getStoredType(model, exportedResolvedTypeAlias.type.typeId);
      assert(functionType.kind === TypeKind.Function);
      expect(functionType.signatures[0].parameters).toHaveLength(1);
      const parameter = getEntity(model, functionType.signatures[0].parameters![0], EntityKind.Parameter);
      expect(resolveType(model, parameter.type).kind).toBe(TypeKind.StringLiteral);
    });

  }

});
