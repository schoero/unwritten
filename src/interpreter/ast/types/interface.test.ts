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
      interface Interface {};
      export type InterfaceType = Interface;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse an interface type", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, exportedTypeAlias.type).kind).toBe(TypeKind.Interface);
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        a: string;
      }
      export type InterfaceType = Interface;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);

    const interfaceType = resolveType(model, exportedTypeAlias.type);
    assert(interfaceType.kind === TypeKind.Interface);

    it("should have a matching kind", () => {
      expect(interfaceType.kind).toBe(TypeKind.Interface);
    });

    it("should have a matching name", () => {
      expect(interfaceType.name).toBe("Interface");
    });

    it("should have the correct amount of members", () => {
      expect(interfaceType.properties).toHaveLength(1);
    });

    it("should have a matching position", () => {
      expect(interfaceType.position).toStrictEqual({
        column: 0,
        file: "/index.ts",
        line: 1
      });
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        (): void;
        new (): void;
        method(a: number): void;
        method(a: string): void;
        prop: string;
        funcProp: () => void;
        get getter(): string;
        set setter(value: string);
      }
      export type InterfaceType = Interface;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);

    const interfaceType = resolveType(model, exportedTypeAlias.type);
    assert(interfaceType.kind === TypeKind.Interface);

    it("should be able to handle construct signatures", () => {
      expect(interfaceType.constructSignatures).toHaveLength(1);
    });

    it("should be able to handle call signatures", () => {
      expect(interfaceType.callSignatures).toHaveLength(1);
    });

    it("should be able to handle properties", () => {
      expect(interfaceType.properties).toHaveLength(2);
    });

    it("should be able to handle overloaded methods", () => {
      expect(interfaceType.methods).toHaveLength(1);
      expect(getEntity(model, interfaceType.methods[0], EntityKind.Method).signatures).toHaveLength(2);
    });

    it("should differentiate between methods and function properties", () => {
      expect(getEntities(model, interfaceType.methods, EntityKind.Method).find(m => m.name === "method")).toBeDefined();
      expect(getEntities(model, interfaceType.properties, EntityKind.Property).find(p => p.name === "funcProp")).toBeDefined();
    });

    it("should be able to handle getters", () => {
      const accessors = getEntities(model, interfaceType.accessors, EntityKind.Accessor);
      expect(accessors.filter(accessor => accessor.getter)).toHaveLength(1);
    });

    it("should be able to handle setters", () => {
      const accessors = getEntities(model, interfaceType.accessors, EntityKind.Accessor);
      expect(accessors.filter(accessor => accessor.setter)).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        a: string;
      }
      interface Interface {
        b: number;
      }
      export type InterfaceType = Interface;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);

    const interfaceType = resolveType(model, exportedTypeAlias.type);
    assert(interfaceType.kind === TypeKind.Interface);

    it("should merge multiple interfaces with the same name", () => {
      expect(interfaceType.properties).toHaveLength(2);
    });

  }

  {

    const testFileContent = ts`
      interface InterfaceA {
        a: string;
      }
      interface InterfaceB extends InterfaceA {
        b: string;
      }
      interface InterfaceC extends InterfaceB {
        c: string;
      }
      export type InterfaceTypeB = InterfaceB;
      export type InterfaceTypeC = InterfaceC;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasBSymbol = exportedSymbols.find(s => s.name === "InterfaceTypeB")!;
    const exportedTypeAliasCSymbol = exportedSymbols.find(s => s.name === "InterfaceTypeC")!;
    const exportedTypeAliasB = getEntity(model, getSymbolId(ctx, exportedTypeAliasBSymbol), EntityKind.TypeAlias);
    const exportedTypeAliasC = getEntity(model, getSymbolId(ctx, exportedTypeAliasCSymbol), EntityKind.TypeAlias);

    assert(exportedTypeAliasB.type.kind === TypeKind.TypeReference);
    assert(exportedTypeAliasC.type.kind === TypeKind.TypeReference);

    const interfaceTypeB = resolveType(model, exportedTypeAliasB.type);
    assert(interfaceTypeB.kind === TypeKind.Interface);
    const interfaceTypeC = resolveType(model, exportedTypeAliasC.type);
    assert(interfaceTypeC.kind === TypeKind.Interface);

    it("should be able to parse inheritance", () => {

      expect(interfaceTypeB.properties).toHaveLength(2);
      expect(getEntity(model, interfaceTypeB.properties[0], EntityKind.Property).name).toBe("b");
      expect(getEntity(model, interfaceTypeB.properties[1], EntityKind.Property).name).toBe("a");

      expect(interfaceTypeC.properties).toHaveLength(3);
      expect(getEntity(model, interfaceTypeC.properties[0], EntityKind.Property).name).toBe("c");
      expect(getEntity(model, interfaceTypeC.properties[1], EntityKind.Property).name).toBe("b");
      expect(getEntity(model, interfaceTypeC.properties[2], EntityKind.Property).name).toBe("a");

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
      interface InterfaceC extends InterfaceA, InterfaceB {
        c: string;
      }
      export type InterfaceTypeC = InterfaceC;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedTypeAliasCSymbol = exportedSymbols.find(s => s.name === "InterfaceTypeC")!;
    const exportedTypeAliasC = getEntity(model, getSymbolId(ctx, exportedTypeAliasCSymbol), EntityKind.TypeAlias);

    assert(exportedTypeAliasC.type.kind === TypeKind.TypeReference);

    const interfaceTypeC = resolveType(model, exportedTypeAliasC.type);
    assert(interfaceTypeC.kind === TypeKind.Interface);

    it("should be able to handle multiple extended interfaces at the same time", () => {
      expect(interfaceTypeC.properties).toHaveLength(3);
      expect(getEntity(model, interfaceTypeC.properties[0], EntityKind.Property).name).toBe("c");
      expect(getEntity(model, interfaceTypeC.properties[1], EntityKind.Property).name).toBe("a");
      expect(getEntity(model, interfaceTypeC.properties[2], EntityKind.Property).name).toBe("b");
    });

  }

  {

    const testFileContent = ts`
      export interface GenericInterface<T> {
        b: T;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceSymbol = exportedSymbols.find(s => s.name === "GenericInterface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, exportedInterfaceSymbol), EntityKind.Interface);

    it("should support generics", () => {
      expect(exportedInterface.typeParameters).toHaveLength(1);
      expect(getEntity(model, exportedInterface.typeParameters![0], EntityKind.TypeParameter).name).toBe("T");

      expect(exportedInterface.properties).toHaveLength(1);
      const property = getEntity(model, exportedInterface.properties[0], EntityKind.Property);
      assert(property.type.kind === TypeKind.TypeReference);
      expect(resolveType(model, property.type).kind).toBe(TypeKind.TypeParameter);
    });

  }

  {

    const testFileContent = ts`
      interface Interface {
        /**
         * Event description
         * @eventProperty
         */
        event;
      };
      export type InterfaceType = Interface;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "InterfaceType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse an interface type", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      const interfaceType = resolveType(model, exportedTypeAlias.type);
      assert(interfaceType.kind === TypeKind.Interface);

      expect(interfaceType.events).toHaveLength(1);
      const event = getEntity(model, interfaceType.events[0], EntityKind.Property);
      expect(event.name).toBe("event");

      const [description] = event.description!;
      {
        const jsdocText = description;
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Event description");
      }

      expect(interfaceType.properties).toHaveLength(0);
    });

  }

});
