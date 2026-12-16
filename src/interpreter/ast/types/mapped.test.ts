import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, getStoredType, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


// https://github.com/microsoft/TypeScript/pull/12589

scope("Interpreter", TypeKind.Mapped, () => {

  {

    const testFileContent = ts`
      export type MappedTypeLiteral = {
        readonly [K in "A" | "B"]?: string;
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "MappedTypeLiteral")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse mapped types", () => {
      expect(exportedTypeAlias.type.kind).toBe(TypeKind.Mapped);
    });

    it("should be have matching modifiers", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      expect(exportedTypeAlias.type.readonly).toBe(true);
      expect(exportedTypeAlias.type.optional).toBe(true);
    });

    it("should the correct amount of properties", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      const mappedType = getStoredType(model, exportedTypeAlias.type.typeId);
      assert(mappedType.kind === TypeKind.TypeLiteral);
      expect(mappedType.properties).toHaveLength(2);
    });

    it("should have matching properties", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      const mappedType = getStoredType(model, exportedTypeAlias.type.typeId);
      assert(mappedType.kind === TypeKind.TypeLiteral);
      const [propertyA, propertyB] = mappedType.properties.map(id => getEntity(model, id, EntityKind.Property));
      expect(propertyA.type.kind).toBe(TypeKind.String);
      expect(propertyA.name).toBe("A");
      expect(propertyB.type.kind).toBe(TypeKind.String);
      expect(propertyB.name).toBe("B");
    });

    it("should have a correct type parameter", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);

      const typeParameter = getEntity(model, exportedTypeAlias.type.typeParameter, EntityKind.TypeParameter);
      expect(typeParameter.name).toBe("K");
      expect(typeParameter.constraint).toBeDefined();
      assert(typeParameter.constraint!.kind === TypeKind.Union);
      expect(typeParameter.constraint.types).toHaveLength(2);
    });

  }

  {

    const testFileContent = ts`
      export type MappedTypeLiteral<T extends string> = {
        [K in T]: K extends "B" ? "b" : "a";
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "MappedTypeLiteral")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse mapped types", () => {
      expect(exportedTypeAlias.type.kind).toBe(TypeKind.Mapped);
    });

    it("should not have properties if the type parameter is not known", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      const mappedType = getStoredType(model, exportedTypeAlias.type.typeId);
      assert(mappedType.kind === TypeKind.TypeLiteral);
      expect(mappedType.properties).toHaveLength(0);
    });

    it("should have a correct type parameter", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);

      const typeParameter = getEntity(model, exportedTypeAlias.type.typeParameter, EntityKind.TypeParameter);
      expect(typeParameter.name).toBe("K");
      expect(typeParameter.constraint).toBeDefined();
      assert(typeParameter.constraint!.kind === TypeKind.TypeReference);

      expect(typeParameter.constraint.name).toBe("T");

      const constraint = resolveType(model, typeParameter.constraint);
      assert(constraint.kind === TypeKind.TypeParameter);
      expect(constraint.constraint?.kind).toBe(TypeKind.String);
    });

    it("should have a correct valueType", () => {

      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      assert(exportedTypeAlias.type.valueType?.kind === TypeKind.Conditional);
      assert(exportedTypeAlias.type.valueType.checkType.kind === TypeKind.TypeReference);

      expect(resolveType(model, exportedTypeAlias.type.valueType.checkType).kind).toBe(TypeKind.TypeParameter);
      expect(exportedTypeAlias.type.valueType.checkType.name).toBe("K");

      assert(exportedTypeAlias.type.valueType.extendsType.kind === TypeKind.StringLiteral);
      expect(exportedTypeAlias.type.valueType.extendsType.value).toBe("B");

      assert(exportedTypeAlias.type.valueType.trueType.kind === TypeKind.StringLiteral);
      expect(exportedTypeAlias.type.valueType.trueType.value).toBe("b");

      assert(exportedTypeAlias.type.valueType.falseType.kind === TypeKind.StringLiteral);
      expect(exportedTypeAlias.type.valueType.falseType.value).toBe("a");

    });

  }

  {

    const testFileContent = ts`
      type Test = "string"
      export type MappedTypeLiteral = {
        [K in "A" | "B"]: Test;
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "MappedTypeLiteral")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should return the declared type if available", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.Mapped);
      assert(exportedTypeAlias.type.valueType?.kind === TypeKind.TypeReference);
      expect(exportedTypeAlias.type.valueType.name).toBe("Test");
    });

  }

  {

    const testFileContent = ts`
      export type Mapped = Record<"a" | "b", string>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Mapped")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should interpret the members of library mapped types as properties", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedTypeAlias.type.target).toBeUndefined();
      const mappedType = resolveType(model, exportedTypeAlias.type);
      assert(mappedType.kind === TypeKind.TypeLiteral);
      const properties = getEntities(model, mappedType.properties, EntityKind.Property);
      expect(properties.map(property => property.name)).toStrictEqual(["a", "b"]);
    });

  }

});
