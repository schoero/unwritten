import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.Expression, () => {

  {

    const testFileContent = ts`
      class Base {
      }
      export class Class extends Base {
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should be able to parse expressions", () => {
      expect(exportedClass.heritage).toBeDefined();
      expect(exportedClass.heritage!.name).toBe("Base");
    });

  }

  {

    const testFileContent = ts`
      export class Base<T> {
        prop: T;
      }
      export class Class extends Base<"test"> { }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should support type arguments in class heritage clauses", () => {
      expect(exportedClass.heritage).toBeDefined();
      expect(exportedClass.heritage!.typeArguments).toBeDefined();
      expect(exportedClass.heritage!.typeArguments).toHaveLength(1);
      expect(exportedClass.heritage!.typeArguments![0].kind).toBe(TypeKind.StringLiteral);
    });

    it("should resolve properties based on a type argument of a class heritage clause", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      expect(exportedClass.heritage).toBeDefined();
      assert(instanceType.kind === TypeKind.Object);
      expect(instanceType.properties).toBeDefined();
      expect(instanceType.properties).toHaveLength(1);
      expect(resolveType(model, getEntity(model, instanceType.properties[0], EntityKind.Property).type).kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      interface Base<T> {
        prop: T;
      }
      export interface Interface extends Base<"test"> {
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const exportedInterfaceSymbol = exportedSymbols.find(s => s.name === "Interface")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, exportedInterfaceSymbol), EntityKind.Interface);

    it("should support type arguments in interface heritage clauses", () => {
      expect(exportedInterface.heritage).toBeDefined();
      expect(exportedInterface.heritage!).toHaveLength(1);
      expect(exportedInterface.heritage![0].typeArguments).toHaveLength(1);
      expect(exportedInterface.heritage![0].typeArguments![0].kind).toBe(TypeKind.StringLiteral);
    });

    it("should resolve properties based on a type argument of a interface heritage clause", () => {
      const instanceType = resolveType(model, exportedInterface.heritage![0].instanceType);
      expect(exportedInterface.heritage).toBeDefined();
      expect(exportedInterface.heritage!).toHaveLength(1);
      assert(instanceType.kind === TypeKind.Object);
      expect(instanceType.properties).toBeDefined();
      expect(instanceType.properties).toHaveLength(1);
      expect(resolveType(model, getEntity(model, instanceType.properties[0], EntityKind.Property).type).kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      class Base {
        public memberProp?: string;
      }

      class Base2 {
        static staticProp?: string;
      }

      function getBase() {
        return Math.random() > 0.5 ? Base2 : Base;
      }

      export class Class extends getBase() {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    // TypeScript doesn't support inferring from a union of classes yet
    it.fails("should be able to parse call expressions", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      const staticType = resolveType(model, exportedClass.heritage!.staticType);
      expect(exportedClass.heritage).toBeDefined();
      expect(exportedClass.heritage!.kind).toBe(TypeKind.Expression);
      assert(instanceType.kind === TypeKind.Union);
      assert(staticType.kind === TypeKind.Union);
      expect(instanceType.types).toHaveLength(2);
      expect(staticType.types).toHaveLength(2);
    });

  }

  {

    const testFileContent = ts`
      class Base {
        prop?: string;
      }

      class Base2 {
        prop?: number;
      }

      interface Bases {
        prop?: string | number;
      }

      interface BasesConstructor {
        new (): Bases;
      }

      function getBase(): BasesConstructor {
        return Math.random() >= 0.5 ? Base : Base2;
      }

      export class Class extends getBase() {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should be able to parse call expressions", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      const staticType = resolveType(model, exportedClass.heritage!.staticType);
      expect(exportedClass.heritage).toBeDefined();
      expect(exportedClass.heritage!.kind).toBe(TypeKind.Expression);
      assert(instanceType.kind === TypeKind.Interface);
      assert(staticType.kind === TypeKind.Interface);
      expect(instanceType.properties).toHaveLength(1);
      expect(staticType.properties).toHaveLength(0);
      expect(getEntity(model, instanceType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.Union);
    });

  }

  {

    const testFileContent = ts`
      class Base<T> {
        prop: T;
      }
      function getBase() {
        return Base;
      }
      export class Class extends getBase()<"test"> {
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should be able to resolve type parameters with the supplied type arguments via an expression", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      expect(exportedClass.heritage).toBeDefined();
      assert(instanceType.kind === TypeKind.Object);
      expect(instanceType.properties).toBeDefined();
      expect(instanceType.properties).toHaveLength(1);
      expect(resolveType(model, getEntity(model, instanceType.properties[0], EntityKind.Property).type).kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      class Base {
        static staticProp: string;
        public memberProp: string = "test";
      }
      function getBase() {
        return Base;
      }
      export class Class extends getBase() {
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should resolve static and member properties when extended via call expression", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      const staticType = resolveType(model, exportedClass.heritage!.staticType);
      expect(exportedClass.heritage).toBeDefined();
      expect(staticType).toBeDefined();
      assert(staticType.kind === TypeKind.Object);
      expect(staticType.properties).toBeDefined();
      expect(staticType.properties).toHaveLength(1);
      expect(getEntity(model, staticType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);
      expect(getEntity(model, staticType.properties[0], EntityKind.Property).name).toBe("staticProp");

      expect(instanceType).toBeDefined();
      assert(instanceType.kind === TypeKind.Object);
      expect(instanceType.properties).toBeDefined();
      expect(instanceType.properties).toHaveLength(1);
      expect(getEntity(model, instanceType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);
      expect(getEntity(model, instanceType.properties[0], EntityKind.Property).name).toBe("memberProp");
    });

  }

  {

    const testFileContent = ts`
      class Base {
        static staticProp: string;
        public memberProp: string = "Test";
      }
      export class Class extends Base {
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const exportedClass = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Class);

    it("should resolve static and member properties when extended directly", () => {
      const instanceType = resolveType(model, exportedClass.heritage!.instanceType);
      const staticType = resolveType(model, exportedClass.heritage!.staticType);
      expect(exportedClass.heritage).toBeDefined();
      expect(staticType).toBeDefined();
      assert(staticType.kind === TypeKind.Object);
      expect(staticType.properties).toBeDefined();
      expect(staticType.properties).toHaveLength(1);
      expect(getEntity(model, staticType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);
      expect(getEntity(model, staticType.properties[0], EntityKind.Property).name).toBe("staticProp");

      expect(instanceType).toBeDefined();
      assert(instanceType.kind === TypeKind.Object);
      expect(instanceType.properties).toBeDefined();
      expect(instanceType.properties).toHaveLength(1);
      expect(getEntity(model, instanceType.properties[0], EntityKind.Property).type.kind).toBe(TypeKind.String);
      expect(getEntity(model, instanceType.properties[0], EntityKind.Property).name).toBe("memberProp");
    });

  }

});
