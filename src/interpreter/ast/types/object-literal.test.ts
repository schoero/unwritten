import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntities, getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.ObjectLiteral, () => {

  {

    const testFileContent = ts`
      export const objectLiteral = {
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "objectLiteral")!;
    const exportedVariable = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Variable);

    it("should be able to parse object literals", () => {
      expect(resolveType(model, exportedVariable.type).kind).toBe(TypeKind.ObjectLiteral);
    });

  }

  {

    const testFileContent = ts`
      export const objectLiteral = {
        prop: "hello",
        funcProp: () => { },
        method() {},
        get getter() { return "hello"; },
        set setter(value: string) { }
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "objectLiteral")!;
    const exportedVariable = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Variable);
    const objectLiteralType = resolveType(model, exportedVariable.type);

    it("should be able to handle properties", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(objectLiteralType.properties).toHaveLength(2);
    });

    it("should be able to handle methods", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(objectLiteralType.methods).toHaveLength(1);
    });

    it("should differentiate between methods and function properties", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(getEntities(model, objectLiteralType.methods, EntityKind.Method).find(m => m.name === "method")).toBeDefined();
      expect(getEntities(model, objectLiteralType.properties, EntityKind.Property).find(p => p.name === "funcProp")).toBeDefined();
    });

    it("should be able to handle getters", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(getEntities(model, objectLiteralType.accessors, EntityKind.Accessor).filter(accessor => accessor.getter)).toHaveLength(1);
    });

    it("should be able to handle setters", () => {
      assert(objectLiteralType.kind === TypeKind.ObjectLiteral);
      expect(getEntities(model, objectLiteralType.accessors, EntityKind.Accessor).filter(accessor => accessor.setter)).toHaveLength(1);
    });

  }

});
