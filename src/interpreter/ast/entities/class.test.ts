/* eslint-disable eslint-plugin-typescript/naming-convention */
import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntities, getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Class, () => {

  {

    const testFileContent = ts`
      export class Class {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should be able to interpret a class", () => {
      expect(exportedClass.kind).toBe(EntityKind.Class);
    });

  }

  {

    const testFileContent = ts`
      export class Class {
        constructor() {}
        public property: number = 1;
        public method() {}
        public get getter(): string { return ""; }
        public set setter(value: string) {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should have a constructor", () => {
      expect(exportedClass.ctor).toBeDefined();
    });

    it("should have a property", () => {
      expect(exportedClass.properties).toBeDefined();
      expect(exportedClass.properties).toHaveLength(1);
    });

    it("should have a method", () => {
      expect(exportedClass.methods).toBeDefined();
      expect(exportedClass.methods).toHaveLength(1);
    });

    it("should have a getter", () => {
      const accessors = getEntities(model, exportedClass.accessors, EntityKind.Accessor);
      expect(accessors.filter(accessor => accessor.getter)).toHaveLength(1);
    });

    it("should have a setter", () => {
      const accessors = getEntities(model, exportedClass.accessors, EntityKind.Accessor);
      expect(accessors.filter(accessor => accessor.setter)).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      /**
       * Class description
       * @example Class example
       */
      export class Class {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should have a matching name", () => {
      expect(exportedClass.name).toBe("Class");
    });

    it("should have a matching id", () => {
      expect(exportedClass.symbolId).toBe(getSymbolId(ctx, exportedSymbols[0]));
    });

    it("should have a matching description", () => {
      expect(exportedClass.description).toHaveLength(1);
      {
        const jsdocText = exportedClass.description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Class description");
      }
    });

    it("should have a matching example", () => {
      expect(exportedClass.example).toHaveLength(1);
      {
        const jsdocText = exportedClass.example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Class example");
      }
    });

  }

  {

    const testFileContent = ts`
      export abstract class Class {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should support the abstract modifier", () => {
      expect(exportedClass.modifiers).toContain("abstract");
    });

  }

  {

    const testFileContent = ts`
      export class Class<T> {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should support type parameters", () => {
      expect(exportedClass.typeParameters).toBeDefined();
      expect(exportedClass.typeParameters!).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      export class Class {
        /**
         * Event description
         * @eventProperty
         */
        event;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should have an event", () => {
      expect(exportedClass.events).toBeDefined();
      expect(exportedClass.events).toHaveLength(1);
      expect(getEntity(model, exportedClass.events[0], EntityKind.Property).name).toBe("event");

      {
        const jsdocText = getEntity(model, exportedClass.events[0], EntityKind.Property).description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Event description");
      }

      expect(exportedClass.properties).toHaveLength(0);
    });

  }

  {

    const testFileContent = ts`
      export class Class {
        public hidden: string = "";
        public visible: string = "";
        public hiddenMethod(): void {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent, undefined, {
      interpreterConfig: {
        exclude: {
          "index.ts": ["hidden", "hiddenMethod"]
        }
      }
    });

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should not list excluded members", () => {
      expect(getEntities(model, exportedClass.properties, EntityKind.Property).map(property => property.name)).toStrictEqual(["visible"]);
      expect(exportedClass.methods).toHaveLength(0);
    });

  }

  {

    const testFileContent = ts`
      export const hidden = "";
      export type Hidden = string;
      export class Class {
        public method<Hidden>(hidden: Hidden): void {}
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent, undefined, {
      interpreterConfig: {
        exclude: {
          "index.ts": ["hidden", "Hidden"]
        }
      }
    });

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should not remove parameters and type parameters with an excluded name", () => {
      const [method] = getEntities(model, exportedClass.methods, EntityKind.Method);
      const [signature] = method.signatures;
      expect(getEntities(model, signature.parameters!, EntityKind.Parameter).map(parameter => parameter.name)).toStrictEqual(["hidden"]);
      expect(getEntities(model, signature.typeParameters!, EntityKind.TypeParameter).map(typeParameter => typeParameter.name)).toStrictEqual(["Hidden"]);
    });

  }

});
