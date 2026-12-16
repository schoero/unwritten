import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isNumberLiteralType, isTypeReferenceType, isUnionType, isUnresolvedType } from "unwritten:typeguards/types";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.Unresolved, () => {

  {

    const testFileContent = ts`
      export type Unresolved = Symbol;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent, undefined, {
      interpreterConfig: {
        exclude: ["node_modules/**/*"]
      }
    });

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "Unresolved")!;
    const exportedReferenceTypeAlias = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    it("should create an unresolved type reference type if excluded specifically", () => {
      assert(exportedReferenceTypeAlias.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, exportedReferenceTypeAlias.type).kind).toBe(TypeKind.Unresolved);
    });

  }

  {

    const testFileContent = ts`
      export type UnresolvedSet = Set<string>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "UnresolvedSet")!;
    const exportedReferenceTypeAlias = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    it("should create an unresolved type reference type for a Set with one type argument", () => {
      assert(exportedReferenceTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedReferenceTypeAlias.type.typeArguments).toHaveLength(1);
      expect(resolveType(model, exportedReferenceTypeAlias.type).kind).toBe(TypeKind.Unresolved);
    });

  }

  {

    const testFileContent = ts`
      export type UnresolvedMap = Map<string, number>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "UnresolvedMap")!;
    const exportedReferenceTypeAlias = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    it("should create an unresolved type reference type for a Map with two type arguments", () => {
      assert(exportedReferenceTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedReferenceTypeAlias.type.typeArguments).toHaveLength(2);
      expect(resolveType(model, exportedReferenceTypeAlias.type).kind).toBe(TypeKind.Unresolved);
    });

  }

  {

    const testFileContent = ts`
      export type UnresolvedPromise = Promise<string>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "UnresolvedPromise")!;
    const exportedReferenceTypeAlias = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    it("should create an unresolved type reference type for a Promise", () => {
      assert(exportedReferenceTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedReferenceTypeAlias.type.typeArguments).toHaveLength(1);
      expect(resolveType(model, exportedReferenceTypeAlias.type).kind).toBe(TypeKind.Unresolved);
    });

  }

  {

    const testFileContent = ts`
      export function* generatorFunction() {
        yield 1;
        yield 2;
        yield 3;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedFunctionSymbol = exportedSymbols.find(s => s.name === "generatorFunction")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, exportedFunctionSymbol), EntityKind.Function);

    it("should create an unresolved type reference type for a generator function", () => {
      const { returnType } = exportedFunction.signatures[0];
      assert(isTypeReferenceType(returnType));
      expect(isUnresolvedType(resolveType(model, returnType))).toBe(true);
      expect(returnType.typeArguments?.length).toBe(1 + 2);

      const yieldType = resolveType(model, returnType.typeArguments![0]);
      assert(isUnionType(yieldType));

      const [first, second, third] = yieldType.types;
      assert(isNumberLiteralType(first));
      expect(first.value).toBe(1);
      assert(isNumberLiteralType(second));
      expect(second.value).toBe(2);
      assert(isNumberLiteralType(third));
      expect(third.value).toBe(3);
    });

  }

  {

    const testFileContent = ts`
      export async function test() {
        return "test";
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedFunctionSymbol = exportedSymbols.find(s => s.name === "test")!;
    const exportedFunctionEntity = getEntity(model, getSymbolId(ctx, exportedFunctionSymbol), EntityKind.Function);

    it("should create an unresolved type reference type for an async function", () => {
      expect(resolveType(model, exportedFunctionEntity.signatures[0].returnType).kind).toBe(TypeKind.Unresolved);
    });

  }

});
