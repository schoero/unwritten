import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Interface, () => {

  {

    const testFileContent = ts`
      export interface Interface {};
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should be able to parse an interface", () => {
      expect(exportedInterface.kind).toBe(EntityKind.Interface);
    });

  }

  {

    const testFileContent = ts`
      export interface Interface {
        (): void;
        new (): void;
        method(a: number): void;
        method(a: string): void;
        prop: string;
        funcProp: () => void;
        get getter(): string;
        set setter(value: string);
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should be able to handle construct signatures", () => {
      expect(exportedInterface.constructSignatures).toHaveLength(1);
    });

    it("should be able to handle call signatures", () => {
      expect(exportedInterface.callSignatures).toHaveLength(1);
    });

    it("should be able to handle properties", () => {
      expect(exportedInterface.properties).toHaveLength(2);
    });

    it("should be able to handle overloaded methods", () => {
      expect(exportedInterface.methodSignatures).toHaveLength(2);
    });

    it("should differentiate between methods and function properties", () => {
      expect(exportedInterface.methodSignatures.find(m => m.name === "method")).toBeDefined();
      expect(getEntities(model, exportedInterface.properties, EntityKind.Property).find(p => p.name === "funcProp")).toBeDefined();
    });

    it("should be able to handle getters", () => {
      expect(exportedInterface.getterSignatures).toHaveLength(1);
    });

    it("should be able to handle setters", () => {
      expect(exportedInterface.setterSignatures).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      /** 
       * Interface description 
       * @example Interface example
       */
      export interface Interface {
        a: string;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should have a matching kind", () => {
      expect(exportedInterface.kind).toBe(EntityKind.Interface);
    });

    it("should have a matching name", () => {
      expect(exportedInterface.name).toBe("Interface");
    });

    it("should have the correct amount of members", () => {
      expect(exportedInterface.properties).toHaveLength(1);
    });

    it("should have a matching description", () => {
      expect(exportedInterface.description).toHaveLength(1);
      {
        const jsdocText = exportedInterface.description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Interface description");
      }
    });

    it("should have a matching example", () => {
      expect(exportedInterface.example).toHaveLength(1);
      {
        const jsdocText = exportedInterface.example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Interface example");
      }
    });

    it("should have a matching position", () => {
      expect(exportedInterface.position).toStrictEqual({
        column: 0,
        file: "/index.ts",
        line: 5
      });
    });

  }

  {

    const testFileContent = ts`
      export interface Interface {
        a: string;
      }
      export interface Interface {
        b: number;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should merge multiple interfaces with the same name", () => {
      expect(exportedInterface.properties).toHaveLength(2);
    });

  }

  {

    const testFileContent = ts`
      interface InterfaceA {
        a: string;
      }
      export interface InterfaceB extends InterfaceA {
        b: string;
      }
      export interface InterfaceC extends InterfaceB {
        c: string;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceBSymbol = exportedSymbols.find(s => s.name === "InterfaceB")!;
    const exportedInterfaceCSymbol = exportedSymbols.find(s => s.name === "InterfaceC")!;
    const exportedInterfaceB = getEntity(model, getSymbolId(ctx, exportedInterfaceBSymbol), EntityKind.Interface);
    const exportedInterfaceC = getEntity(model, getSymbolId(ctx, exportedInterfaceCSymbol), EntityKind.Interface);

    it("should be able to parse inheritance", () => {

      expect(exportedInterfaceB.properties).toHaveLength(1);
      expect(getEntity(model, exportedInterfaceB.properties[0], EntityKind.Property).name).toBe("b");
      expect(exportedInterfaceB.heritage).toBeDefined();
      expect(exportedInterfaceB.heritage).toHaveLength(1);

      const heritageB0 = resolveType(model, exportedInterfaceB.heritage![0].instanceType);
      assert(heritageB0.kind === TypeKind.Interface);
      expect(heritageB0.properties).toHaveLength(1);
      expect(getEntity(model, heritageB0.properties[0], EntityKind.Property).name).toBe("a");

      expect(exportedInterfaceC.properties).toHaveLength(1);
      expect(getEntity(model, exportedInterfaceC.properties[0], EntityKind.Property).name).toBe("c");
      expect(exportedInterfaceC.heritage).toBeDefined();
      expect(exportedInterfaceC.heritage).toHaveLength(1);

      const heritageC0 = resolveType(model, exportedInterfaceC.heritage![0].instanceType);
      assert(heritageC0.kind === TypeKind.Interface);
      expect(heritageC0.properties).toHaveLength(2);
      expect(getEntity(model, heritageC0.properties[1], EntityKind.Property).name).toBe("a");
      expect(getEntity(model, heritageC0.properties[0], EntityKind.Property).name).toBe("b");

    });

  }

  {

    const testFileContent = ts`
      interface InterfaceA {
        a: string;
      }
      interface InterfaceB {
        b: string;
      }
      export interface InterfaceC extends InterfaceA, InterfaceB {
        c: string;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceCSymbol = exportedSymbols.find(s => s.name === "InterfaceC")!;
    const exportedInterfaceC = getEntity(model, getSymbolId(ctx, exportedInterfaceCSymbol), EntityKind.Interface);

    it("should be able to handle multiple extended interfaces at the same time", () => {

      expect(exportedInterfaceC.properties).toHaveLength(1);

      expect(exportedInterfaceC.heritage).toBeDefined();
      expect(exportedInterfaceC.heritage).toHaveLength(2);

      const heritageC0 = resolveType(model, exportedInterfaceC.heritage![0].instanceType);
      assert(heritageC0.kind === TypeKind.Interface);
      expect(heritageC0.properties).toHaveLength(1);
      expect(getEntity(model, heritageC0.properties[0], EntityKind.Property).name).toBe("a");

      const heritageC1 = resolveType(model, exportedInterfaceC.heritage![1].instanceType);
      assert(heritageC1.kind === TypeKind.Interface);
      expect(heritageC1.properties).toHaveLength(1);
      expect(getEntity(model, heritageC1.properties[0], EntityKind.Property).name).toBe("b");

    });

  }

  {

    const testFileContent = ts`
      export interface GenericInterface<T> {
        a: T;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceSymbol = exportedSymbols.find(s => s.name === "GenericInterface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, exportedInterfaceSymbol), EntityKind.Interface);

    it("should support generics in interfaces", () => {
      expect(exportedInterface.typeParameters).toBeDefined();
      expect(exportedInterface.typeParameters).toHaveLength(1);
      expect(exportedInterface.properties).toHaveLength(1);
      const property = getEntity(model, exportedInterface.properties[0], EntityKind.Property);
      assert(property.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, property.type).kind).toBe(TypeKind.TypeParameter);
    });

  }

  {

    const testFileContent = ts`
      export interface GenericInterface<T extends string> {
        a: T;
      }
      export interface GenericInterface<T extends string> {
        b: T;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceSymbol = exportedSymbols.find(s => s.name === "GenericInterface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, exportedInterfaceSymbol), EntityKind.Interface);

    it("should not have duplicate typeParameters on merged interfaces", () => {
      expect(exportedInterface.typeParameters).toBeDefined();
      expect(exportedInterface.typeParameters).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      export interface Interface {
        /**
         * Event description
         * @eventProperty
         */
        event;
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);

    it("should have an event", () => {
      expect(exportedInterface.events).toBeDefined();
      expect(exportedInterface.events).toHaveLength(1);
      expect(getEntity(model, exportedInterface.events[0], EntityKind.Property).name).toBe("event");

      {
        const jsdocText = getEntity(model, exportedInterface.events[0], EntityKind.Property).description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Event description");
      }

      expect(exportedInterface.properties).toHaveLength(0);
    });

  }

});
