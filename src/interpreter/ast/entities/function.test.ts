import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { isTypeReferenceType, isUnresolvedType } from "unwritten:typeguards/types";
import { assert } from "unwritten:utils/general";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.Function, () => {

  {

    const testFileContent = ts`
      /** 
       * Function description
       * @example Function example
       */
      export function functionSymbol(): boolean {
        return true;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);

    it("should have a matching kind", () => {
      expect(exportedFunction.kind).toBe(EntityKind.Function);
    });

    it("should have a matching name", () => {
      expect(exportedFunction.name).toBe("functionSymbol");
    });

    it("should have a matching id", () => {
      expect(exportedFunction.symbolId).toBe(getSymbolId(ctx, symbol));
    });

    it("should have only one signature", () => {
      expect(exportedFunction.signatures).toHaveLength(1);
    });

    it("should have a matching description", () => {
      expect(exportedFunction.signatures[0].description).toHaveLength(1);
      {
        const jsdocText = exportedFunction.signatures[0].description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Function description");
      }
    });

    it("should have a matching example", () => {
      expect(exportedFunction.signatures[0].example).toHaveLength(1);
      {
        const jsdocText = exportedFunction.signatures[0].example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Function example");
      }
    });

  }

  {

    const testFileContent = ts`
      export function functionSymbol(a: string);
      export function functionSymbol(a: string, b: string);
      export function functionSymbol(a: string, b?: string) {
        return true;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);

    it("should support multiple signatures", () => {
      expect(exportedFunction.kind).toBe(EntityKind.Function);
    });
  }

  {

    const testFileContent = ts`
      export async function functionSymbol() {
        return true;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "functionSymbol")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);

    it("should be able to parse an async function", () => {
      expect(exportedFunction.kind).toBe(EntityKind.Function);
      expect(exportedFunction.signatures[0]?.modifiers).toContain("async");
      const { returnType } = exportedFunction.signatures[0];
      assert(isTypeReferenceType(returnType));
      expect(isUnresolvedType(resolveType(model, returnType))).toBe(true);
      expect(returnType.typeArguments?.length).toBe(1);
      expect(returnType.typeArguments?.[0].kind).toBe(TypeKind.Boolean);
    });

  }

});
