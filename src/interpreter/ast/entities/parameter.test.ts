import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Parameter, () => {

  {

    const testFileContent = ts`
      export function functionSymbol(param: string): void {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);

    it("should be able to parse a parameter", () => {
      expect(exportedFunction.kind).toBe(EntityKind.Function);
      expect(exportedFunction.signatures).toHaveLength(1);
      expect(exportedFunction.signatures[0].parameters).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      /**
       * @param param Parameter description
       */
      export function functionSymbol(param: string): void {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);
    const parameter = getEntity(model, exportedFunction.signatures[0].parameters![0], EntityKind.Parameter);

    it("should have a matching kind", () => {
      expect(parameter.kind).toBe(EntityKind.Parameter);
    });

    it("should have a matching name", () => {
      expect(parameter.name).toBe("param");
    });

    it("should have a matching description", () => {
      expect(parameter.description).toHaveLength(1);
      {
        const jsdocText = parameter.description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Parameter description");
      }
    });

    it("should have a matching position", () => {
      expect(parameter.position).toStrictEqual({
        column: 31,
        file: "/index.ts",
        line: 4
      });
    });

    it("should have a matching type", () => {
      expect(parameter.type.kind).toBe(TypeKind.String);
    });

  }

  {

    const testFileContent = ts`
      export function functionSymbol(param?: string): void {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);
    const parameter = getEntity(model, exportedFunction.signatures[0].parameters![0], EntityKind.Parameter);

    it("should be able to handle optional types", () => {
      expect(parameter.type.kind).toBe(TypeKind.String);
      expect(parameter.optional).toBe(true);
    });

  }

  {

    const testFileContent = ts`
      export function functionSymbol(param: string = "test"): void {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);
    const parameter = getEntity(model, exportedFunction.signatures[0].parameters![0], EntityKind.Parameter);

    it("should be able to handle initialized types", () => {
      expect(parameter.type.kind).toBe(TypeKind.String);
      expect(parameter.initializer).toBeDefined();
      expect(parameter.initializer!.kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      export function functionSymbol(...param: string[]): void {}
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);
    const parameter = getEntity(model, exportedFunction.signatures[0].parameters![0], EntityKind.Parameter);

    it("should be able to handle rest types", () => {
      expect(parameter.rest).toBe(true);
      expect(parameter.type.kind).toBe(TypeKind.Array);
    });

  }

});
