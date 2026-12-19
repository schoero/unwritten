import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { isObjectType, isStringLiteralType, isTypeLiteralType, isTypeReferenceType } from "unwritten:typeguards/types";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Property, () => {

  {

    const testFileContent = ts`
      export type TypeAlias = {
        property: string;
      };
      export const objectLiteral = {
        property: "value"
      };
      export class Class {
        property: string;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const typeAliasSymbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const objectLiteralSymbol = exportedSymbols.find(s => s.name === "objectLiteral")!;
    const classSymbol = exportedSymbols.find(s => s.name === "Class")!;

    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, typeAliasSymbol), EntityKind.TypeAlias);
    const exportedObjectLiteral = getEntity(model, getSymbolId(ctx, objectLiteralSymbol), EntityKind.Variable);
    const objectLiteralType = resolveType(model, exportedObjectLiteral.type);
    const exportedClass = getEntity(model, getSymbolId(ctx, classSymbol), EntityKind.Class);

    it("should be able to parse a property from a TypeLiteral", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      expect(exportedTypeAlias.type.properties).toHaveLength(1);
    });

    it("should be able to parse a property from an ObjectLiteral", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(objectLiteralType.properties).toHaveLength(1);
    });

    it("should be able to parse a property from a Class", () => {
      expect(exportedClass.kind).toBe(EntityKind.Class);
      expect(exportedClass.properties).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      export type TypeAlias = {
        /** 
         * Property description 
         * @example Property example
         */
        property: string;
      };
      export const objectLiteral = {
        /** 
         * Property description 
         * @example Property example
         */
        property: "value",
      };
      export class Class {
        /** 
         * Property description 
         * @example Property example
         */
        property: string = "test";
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const typeAliasSymbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const objectLiteralSymbol = exportedSymbols.find(s => s.name === "objectLiteral")!;
    const classSymbol = exportedSymbols.find(s => s.name === "Class")!;

    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, typeAliasSymbol), EntityKind.TypeAlias);
    const exportedObjectLiteral = getEntity(model, getSymbolId(ctx, objectLiteralSymbol), EntityKind.Variable);
    const objectLiteralType = resolveType(model, exportedObjectLiteral.type);
    const exportedClass = getEntity(model, getSymbolId(ctx, classSymbol), EntityKind.Class);

    it("should have a matching name", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      expect(getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property).name).toBe("property");

      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(getEntity(model, objectLiteralType.properties[0], EntityKind.Property).name).toBe("property");

      expect(getEntity(model, exportedClass.properties[0], EntityKind.Property).name).toBe("property");
    });

    it("should have a matching description", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);

      const properties = [
        getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property),
        getEntity(model, objectLiteralType.properties[0], EntityKind.Property),
        getEntity(model, exportedClass.properties[0], EntityKind.Property)
      ];

      for(const property of properties){
        expect(property.description).toHaveLength(1);
        const [description] = property.description!;
        assert(isJSDocText(description));
        expect(description.text).toBe("Property description");
      }
    });

    it("should have a matching example", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);

      const properties = [
        getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property),
        getEntity(model, objectLiteralType.properties[0], EntityKind.Property),
        getEntity(model, exportedClass.properties[0], EntityKind.Property)
      ];

      for(const property of properties){
        expect(property.example).toHaveLength(1);
        const [example] = property.example![0].content;
        assert(isJSDocText(example));
        expect(example.text).toBe("Property example");
      }
    });

    it("should have a matching type", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      expect(getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);

      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(getEntity(model, objectLiteralType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);

      expect(getEntity(model, exportedClass.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);
    });

  }

  {

    const testFileContent = ts`
      export type TypeAlias = {
        optional?: string;
        required: string;
      };
      export class Class {
        optional?: string;
        required: string;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const typeAliasSymbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const classSymbol = exportedSymbols.find(s => s.name === "Class")!;

    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, typeAliasSymbol), EntityKind.TypeAlias);
    const exportedClass = getEntity(model, getSymbolId(ctx, classSymbol), EntityKind.Class);

    it("should correctly flag optional properties", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);
      expect(getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property).optional).toBe(true);
      expect(getEntity(model, exportedTypeAlias.type.properties[1], EntityKind.Property).optional).toBe(false);
      expect(getEntity(model, exportedClass.properties[0], EntityKind.Property).optional).toBe(true);
      expect(getEntity(model, exportedClass.properties[1], EntityKind.Property).optional).toBe(false);
    });

  }

  {

    const testFileContent = ts`
      export type TypeAlias = {
        readonly property: undefined;
      };
      export class Class {
        public publicProperty: undefined;
        private privateProperty: undefined;
        static staticProperty: undefined;
        readonly readonlyProperty: undefined;
        accessor accessorProperty: undefined;
        #nativePrivateProperty: undefined;
      }
      export abstract class AbstractClass {
        abstract abstractProperty: undefined;
      }
      class BaseClass {
        property: undefined;
      }
      export class ExtendedClass extends BaseClass {
        override property: undefined = undefined;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const typeAliasSymbol = exportedSymbols.find(s => s.name === "TypeAlias")!;
    const classSymbol = exportedSymbols.find(s => s.name === "Class")!;
    const abstractClassSymbol = exportedSymbols.find(s => s.name === "AbstractClass")!;
    const extendedClassSymbol = exportedSymbols.find(s => s.name === "ExtendedClass")!;

    const exportedClass = getEntity(model, getSymbolId(ctx, classSymbol), EntityKind.Class);
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, typeAliasSymbol), EntityKind.TypeAlias);
    const exportedAbstractClass = getEntity(model, getSymbolId(ctx, abstractClassSymbol), EntityKind.Class);
    const exportedExtendedClass = getEntity(model, getSymbolId(ctx, extendedClassSymbol), EntityKind.Class);

    it("should support all relevant modifiers", () => {

      assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);

      expect(getEntity(model, exportedTypeAlias.type.properties[0], EntityKind.Property).modifiers).toContain("readonly");

      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "publicProperty")!.modifiers).toContain("public");
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "privateProperty")!.modifiers).toContain("private");
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "staticProperty")!.modifiers).toContain("static");
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "readonlyProperty")!.modifiers).toContain("readonly");
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "accessorProperty")!.modifiers).toContain("accessor");
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).find(property => property.name === "#nativePrivateProperty")!.modifiers).toContain("nativePrivate");

      expect(getEntity(model, exportedAbstractClass.properties[0], EntityKind.Property).modifiers).toContain("abstract");

      expect(getEntity(model, exportedExtendedClass.properties[0], EntityKind.Property).modifiers).toContain("override");

    });

  }

  {

    const testFileContent = ts`
      interface Interface<T extends string> {
        prop: T;
      }
      export type ResolvedType = Interface<"hello">;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "ResolvedType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should resolve instantiated property type references", () => {
      assert(isTypeReferenceType(exportedTypeAlias.type));
      const resolvedType = resolveType(model, exportedTypeAlias.type);
      assert(isObjectType(resolvedType));
      expect(resolvedType.properties).toHaveLength(1);
      const property = getEntity(model, resolvedType.properties[0], EntityKind.Property);
      expect(property.name).toBe("prop");
      const propertyType = resolveType(model, property.type);
      assert(isStringLiteralType(propertyType));
      expect(propertyType.value).toBe("hello");
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        prop: string;
      }
      export class Base<T> {
        public value: T;
        public optional?: Interface;
      }
      export class Derived extends Base<number> {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const baseSymbol = exportedSymbols.find(s => s.name === "Base")!;
    const derivedSymbol = exportedSymbols.find(s => s.name === "Derived")!;
    const exportedBase = getEntity(model, getSymbolId(ctx, baseSymbol), EntityKind.Class);
    const exportedDerived = getEntity(model, getSymbolId(ctx, derivedSymbol), EntityKind.Class);

    it("should keep the written type of optional properties", () => {
      const optional = getEntity(model, exportedBase.properties[1], EntityKind.Property);
      assert(isTypeReferenceType(optional.type));
      expect(optional.type.name).toBe("Interface");
      expect(resolveType(model, optional.type).kind).toBe(TypeKind.Interface);
    });

    it("should type inherited properties with the type arguments of the heritage clause", () => {
      const instanceType = resolveType(model, exportedDerived.heritage!.instanceType);
      assert(isObjectType(instanceType));
      const value = getEntities(model, instanceType.properties, EntityKind.Property).find(property => property.name === "value")!;
      expect(value.type.kind).toBe(TypeKind.Number);
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        get getter(): string;
        /** Method description */
        method(): void;
        optionalMethod?(): void;
      }
      type Mapped<T> = { [Key in keyof T]: T[Key] };
      export type Unchanged = Mapped<Interface>;
      export type AllOptional = Partial<Interface>;
      export type AllRequired = Required<Interface>;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const getPropertiesOfTypeAlias = (name: string) => {
      const symbol = exportedSymbols.find(s => s.name === name)!;
      const typeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);
      const type = resolveType(model, typeAlias.type);
      assert(isTypeLiteralType(type));
      return getEntities(model, type.properties, EntityKind.Property);
    };

    it.each(["Unchanged", "AllOptional", "AllRequired"])("should support methods and getters that became properties of the mapped type of `%s`", name => {
      const [getter, method, optionalMethod] = getPropertiesOfTypeAlias(name);
      expect(getter.name).toBe("getter");
      expect(method.name).toBe("method");
      const description = method.description![0];
      assert(isJSDocText(description));
      expect(description.text).toBe("Method description");
      expect(optionalMethod.name).toBe("optionalMethod");
    });

    it("should use the type of a method instead of its return type", () => {
      const [getter, method] = getPropertiesOfTypeAlias("AllRequired");
      expect(resolveType(model, getter.type).kind).toBe(TypeKind.String);
      expect(resolveType(model, method.type).kind).toBe(TypeKind.Function);
    });

    it("should use the optionality of the mapped type instead of the one of the declaration", () => {
      expect(getPropertiesOfTypeAlias("Unchanged").map(property => property.optional)).toStrictEqual([false, false, true]);
      expect(getPropertiesOfTypeAlias("AllOptional").map(property => property.optional)).toStrictEqual([true, true, true]);
      expect(getPropertiesOfTypeAlias("AllRequired").map(property => property.optional)).toStrictEqual([false, false, false]);
    });

  }

  {

    const testFileContent = ts`
      function func() {}
      func.assigned = 1;
      enum Enum { Member }
      namespace Namespace {
        export function namespaceFunction() {}
      }
      export type Func = Pick<typeof func, "assigned">;
      export type EnumObject = Pick<typeof Enum, "Member">;
      export type NamespaceObject = Pick<typeof Namespace, "namespaceFunction">;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    it.each([
      ["Func", "assigned"],
      ["EnumObject", "Member"],
      ["NamespaceObject", "namespaceFunction"]
    ])("should support the properties of `%s` that are not declared as properties", (typeAliasName, propertyName) => {
      const symbol = exportedSymbols.find(s => s.name === typeAliasName)!;
      const typeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);
      const type = resolveType(model, typeAlias.type);
      assert(isTypeLiteralType(type));
      expect(getEntities(model, type.properties, EntityKind.Property).map(property => property.name)).toStrictEqual([propertyName]);
    });

  }

});
