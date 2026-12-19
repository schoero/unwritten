import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.TypeReference, () => {

  {

    const testFileContent = ts`
      export type A = string;
      export type Reference = A;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasSymbol = exportedSymbols.find(s => s.name === "A")!;
    const exportedTypeAliasEntity = getEntity(model, getSymbolId(ctx, exportedTypeAliasSymbol), EntityKind.TypeAlias);

    const exportedTypeReferenceAliasSymbol = exportedSymbols.find(s => s.name === "Reference")!;
    const exportedReferenceEntity = getEntity(model, getSymbolId(ctx, exportedTypeReferenceAliasSymbol), EntityKind.TypeAlias);

    it("should be able to interpret a type reference", () => {
      expect(exportedReferenceEntity.kind).toBe(EntityKind.TypeAlias);
      expect(exportedReferenceEntity.type.kind).toBe(TypeKind.TypeReference);
    });

    it("should have a matching name", () => {
      assert(exportedReferenceEntity.type.kind === TypeKind.TypeReference);
      expect(exportedReferenceEntity.type.name).toBe("A");
    });

    it("should have a matching target", () => {
      assert(exportedReferenceEntity.type.kind === TypeKind.TypeReference);
      expect(exportedReferenceEntity.type.target).toBe(exportedTypeAliasEntity.symbolId);
    });

    it("should have a matching type", () => {
      const resolvedType = resolveType(model, exportedReferenceEntity.type);
      assert(exportedReferenceEntity.type.kind === TypeKind.TypeReference);
      expect(resolvedType).toBeDefined();
      expect(resolvedType.kind).toBe(TypeKind.String);
    });

  }

  {

    const testFileContent = ts`
      export type Declared<T extends string> = T;
      export type Resolved = Declared<"test">;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const declaredSymbol = exportedSymbols.find(s => s.name === "Declared")!;
    const exportedDeclaredTypeAlias = getEntity(model, getSymbolId(ctx, declaredSymbol), EntityKind.TypeAlias);

    const resolvedSymbol = exportedSymbols.find(s => s.name === "Resolved")!;
    const exportedResolvedTypeAlias = getEntity(model, getSymbolId(ctx, resolvedSymbol), EntityKind.TypeAlias);

    it("should resolve to the actual type for instantiated types", () => {
      const resolvedType = resolveType(model, exportedResolvedTypeAlias.type);
      assert(exportedResolvedTypeAlias.type.kind === TypeKind.TypeReference);
      assert(resolvedType.kind === TypeKind.StringLiteral);
      expect(resolvedType.value).toBe("test");
    });

    it("should not resolve to the actual type for types that are not instantiated", () => {
      assert(exportedDeclaredTypeAlias.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, exportedDeclaredTypeAlias.type).kind).toBe(TypeKind.TypeParameter);
    });

    it("should have a type argument, even though the type gets resolved.", () => {
      assert(exportedResolvedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedResolvedTypeAlias.type.typeArguments).toHaveLength(1);
      assert(exportedResolvedTypeAlias.type.typeArguments![0]?.kind === TypeKind.StringLiteral);
      expect(exportedResolvedTypeAlias.type.typeArguments![0]?.value).toBe("test");
    });

  }

  {

    const testFileContent = ts`
      export interface InterfaceA {
        b: InterfaceB;
      }
      interface InterfaceB {
        a: InterfaceA;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceA")!;
    const interfaceA = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const [propertyB] = getEntities(model, interfaceA.properties, EntityKind.Property);

    it("should reference back to the same entity if interfaces refer to each other", () => {
      assert(propertyB.type.kind === TypeKind.TypeReference);
      const interfaceB = getEntity(model, propertyB.type.target!, EntityKind.Interface);
      expect(interfaceB.name).toBe("InterfaceB");

      const [propertyA] = getEntities(model, interfaceB.properties, EntityKind.Property);
      assert(propertyA.type.kind === TypeKind.TypeReference);
      expect(propertyA.type.target).toBe(interfaceA.symbolId);
    });

    it("should reference back to the same type if interfaces refer to each other", () => {
      const typeB = resolveType(model, propertyB.type);
      assert(typeB.kind === TypeKind.Interface);

      const [propertyA] = getEntities(model, typeB.properties, EntityKind.Property);
      assert(propertyA.type.kind === TypeKind.TypeReference);
      expect(propertyA.type.typeId).toBe(interfaceA.typeId);

      const typeA = resolveType(model, propertyA.type);
      assert(typeA.kind === TypeKind.Interface);
      expect(typeA.properties).toStrictEqual(interfaceA.properties);
    });

  }

});
