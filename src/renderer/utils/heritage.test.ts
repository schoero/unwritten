import { describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import {
  extendClassEntityConstructorsWithHeritage,
  extendClassEntityPropertiesWithHeritage,
  extendInterfaceEntityPropertiesWithHeritage,
  extendInterfaceEntitySignaturesWithHeritage
} from "unwritten:renderer:utils/heritage";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntities, getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Renderer", "utils", () => {

  describe("interface heritage", () => {

    {

      const testFileContent = ts`
        interface InterfaceA {
          propA: string;
          methodA(): void;
        }
        export interface InterfaceB extends InterfaceA {
          propB: string;
          methodB(): void;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "InterfaceB")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);

      it("should inherit properties from parent interface", () => {
        const extendedInterfaceProperties = extendInterfaceEntityPropertiesWithHeritage(model, interfaceEntity);
        expect(extendedInterfaceProperties).toHaveLength(2);
        expect(extendedInterfaceProperties[0].name).toBe("propA");
        expect(extendedInterfaceProperties[1].name).toBe("propB");
      });

      it("should inherit signatures from parent interface", () => {
        const extendedInterfaceProperties = extendInterfaceEntitySignaturesWithHeritage(model, interfaceEntity, "methodSignatures");
        expect(extendedInterfaceProperties).toHaveLength(2);
        expect(extendedInterfaceProperties[0].name).toBe("methodA");
        expect(extendedInterfaceProperties[1].name).toBe("methodB");
      });

    }

    {

      const testFileContent = ts`
        interface InterfaceA {
          prop: string | number;
          method(): string | number ;
        }
        export interface InterfaceB extends InterfaceA {
          prop: string;
          method(): string;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "InterfaceB")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);

      it("should override properties from parent interface", () => {
        const extendedInterfaceProperties = extendInterfaceEntityPropertiesWithHeritage(model, interfaceEntity);
        expect(extendedInterfaceProperties).toHaveLength(1);
        expect(extendedInterfaceProperties[0].name).toBe("prop");
        expect(extendedInterfaceProperties[0].type.kind).toBe(TypeKind.String);
      });

      it("should override signatures from parent interface", () => {
        const extendedInterfaceProperties = extendInterfaceEntitySignaturesWithHeritage(model, interfaceEntity, "methodSignatures");
        expect(extendedInterfaceProperties).toHaveLength(1);
        expect(extendedInterfaceProperties[0].name).toBe("method");
        expect(extendedInterfaceProperties[0].returnType.kind).toBe(TypeKind.String);
      });

    }

    {

      const testFileContent = ts`
        interface InterfaceA {
          methodA(): void;
        }
        interface InterfaceB {
          methodB(a: string): void;
          methodB(a: number): void;
        }
        export interface InterfaceC extends InterfaceA, InterfaceB {
          methodC(a: string): void;
          methodC(a: number): void;
          methodD(): void;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "InterfaceC")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);

      it("should keep the order in which signatures are declared", () => {

        const signatures = extendInterfaceEntitySignaturesWithHeritage(model, interfaceEntity, "methodSignatures");
        const declared = signatures.map(({ name, parameters }) => [
          name,
          ...getEntities(model, parameters ?? [], EntityKind.Parameter).map(parameter => parameter.type.kind)
        ]);

        expect(declared).toStrictEqual([
          ["methodA"],
          ["methodB", TypeKind.String],
          ["methodB", TypeKind.Number],
          ["methodC", TypeKind.String],
          ["methodC", TypeKind.Number],
          ["methodD"]
        ]);

      });

    }

    {

      const testFileContent = ts`
        export interface Interface {
          toString(): string;
          valueOf(): number;
          constructor(): void;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "Interface")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);

      it("should support signatures named like Object.prototype members", () => {
        const extendedInterfaceSignatures = extendInterfaceEntitySignaturesWithHeritage(model, interfaceEntity, "methodSignatures");
        expect(extendedInterfaceSignatures).toHaveLength(3);
        expect(extendedInterfaceSignatures.map(signature => signature.name).sort()).toEqual(["constructor", "toString", "valueOf"]);
      });

    }

    {

      const testFileContent = ts`
        interface InterfaceA {
          toString(): string;
          valueOf(): number;
        }
        export interface InterfaceB extends InterfaceA {
          constructor(): void;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "InterfaceB")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);

      it("should inherit signatures named like Object.prototype members", () => {
        const extendedInterfaceSignatures = extendInterfaceEntitySignaturesWithHeritage(model, interfaceEntity, "methodSignatures");
        expect(extendedInterfaceSignatures).toHaveLength(3);
        expect(extendedInterfaceSignatures.map(signature => signature.name).sort()).toEqual(["constructor", "toString", "valueOf"]);
      });

    }

    {

      const testFileContent = ts`
        interface InterfaceA {
          propA: string;
        }
        export interface InterfaceB extends InterfaceA {
          "__proto__": string;
        }
        export class ClassA {
          propA: string = "";
        }
        export class ClassB extends ClassA {
          "__proto__": string = "";
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const interfaceSymbol = exportedSymbols.find(s => s.name === "InterfaceB")!;
      const interfaceEntity = getEntity(model, getSymbolId(compilerContext, interfaceSymbol), EntityKind.Interface);

      const classSymbol = exportedSymbols.find(s => s.name === "ClassB")!;
      const classEntity = getEntity(model, getSymbolId(compilerContext, classSymbol), EntityKind.Class);

      it("should keep inherited interface properties named __proto__", () => {
        const extendedInterfaceProperties = extendInterfaceEntityPropertiesWithHeritage(model, interfaceEntity);
        expect(extendedInterfaceProperties.map(property => property.name)).toEqual(["propA", "__proto__"]);
      });

      it("should keep inherited class properties named __proto__", () => {
        const extendedClassProperties = extendClassEntityPropertiesWithHeritage(model, classEntity, "properties");
        expect(extendedClassProperties.map(property => property.name)).toEqual(["propA", "__proto__"]);
      });

    }

  });

  describe("class heritage", () => {

    {

      const testFileContent = ts`
        class BaseClass {
          public instanceProperty: string | undefined;
          public static staticProperty: string | undefined;
        }

        export class Class extends BaseClass {
          declare public instanceProperty: undefined;
          declare public static staticProperty: undefined;
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "Class")!;
      const classEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Class);

      const extendedClassProperties = extendClassEntityPropertiesWithHeritage(model, classEntity, "properties");

      it("should inherit properties from parent interface", () => {

        expect(extendedClassProperties).toHaveLength(2);

        expect(extendedClassProperties[0].name).toBe("instanceProperty");
        expect(extendedClassProperties[0].type.kind).toBe(TypeKind.Undefined);
        expect(extendedClassProperties[0].modifiers).not.toContain("static");

        expect(extendedClassProperties[1].name).toBe("staticProperty");
        expect(extendedClassProperties[1].type.kind).toBe(TypeKind.Undefined);
        expect(extendedClassProperties[1].modifiers).toContain("static");

      });

    }

    {

      const testFileContent = ts`
        class BaseClass {
          constructor(param: string) {}
        }
        export class Class extends BaseClass {
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "Class")!;
      const classEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Class);

      const extendedClassConstructor = extendClassEntityConstructorsWithHeritage(model, classEntity);

      it("should inherit the constructor from parent class", () => {
        assert(extendedClassConstructor);
        expect(extendedClassConstructor.signatures).toHaveLength(1);
        expect(extendedClassConstructor.signatures[0].parameters).toHaveLength(1);
      });

    }

    {

      const testFileContent = ts`
        class BaseClass {
          constructor(param: string | number) {
          }
        }
        export class Class extends BaseClass {
          constructor(param: string) {
            super(param);
          }
        }
      `;

      const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

      const symbol = exportedSymbols.find(s => s.name === "Class")!;
      const classEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Class);

      const extendedClassConstructor = extendClassEntityConstructorsWithHeritage(model, classEntity);

      it("should be able to override the parent constructor", () => {

        assert(extendedClassConstructor);
        expect(extendedClassConstructor.signatures).toHaveLength(1);

        assert(extendedClassConstructor.signatures[0].parameters);

        expect(extendedClassConstructor.signatures[0].parameters).toHaveLength(1);
        expect(getEntity(model, extendedClassConstructor.signatures[0].parameters[0], EntityKind.Parameter).type.kind).toBe(TypeKind.String);

      });

    }

  });

});
