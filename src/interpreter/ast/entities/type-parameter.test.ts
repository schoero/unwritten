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


scope("Interpreter", EntityKind.TypeParameter, () => {

  {

    const testFileContent = ts`
      export type GenericTypeAlias<T> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "GenericTypeAlias")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse type parameters", () => {
      expect(exportedTypeAlias.kind).toBe(EntityKind.TypeAlias);
      expect(exportedTypeAlias.typeParameters).toBeDefined();
      expect(exportedTypeAlias.typeParameters).toHaveLength(1);
    });

    it("should have a matching type parameter name", () => {
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).name).toBe("T");
    });

    it("should have a matching type parameter kind", () => {
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).kind).toBe(EntityKind.TypeParameter);
    });

  }

  {

    const testFileContent = ts`
      export type Generic<T extends string> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Generic")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have a matching constraint", () => {
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).constraint).toBeDefined();
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).constraint!.kind).toBe(TypeKind.String);
    });

  }

  {

    const testFileContent = ts`
      export type Generic<T extends string = "hello"> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Generic")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have a matching initializer", () => {
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).initializer!.kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      /**
       * @template T Generic type parameter description
       */
      export type Generic<T extends string> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Generic")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should have a type parameter description", () => {
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).description).toBeDefined();
      expect(getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).description).toHaveLength(1);
      {
        const jsdocText = getEntity(model, exportedTypeAlias.typeParameters![0], EntityKind.TypeParameter).description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Generic type parameter description");
      }
    });

  }

  {

    const testFileContent = ts`
      export interface Comparable<T extends Comparable<T>> {
        compare(other: T): number;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Comparable")!;
    const exportedInterface = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Interface);
    const typeParameter = getEntity(model, exportedInterface.typeParameters![0], EntityKind.TypeParameter);

    it("should support type parameters that are constrained by their own declaration", () => {
      assert(typeParameter.constraint?.kind === TypeKind.TypeReference);
      expect(typeParameter.constraint.target).toBe(exportedInterface.symbolId);
      const [typeArgument] = typeParameter.constraint.typeArguments!;
      assert(typeArgument.kind === TypeKind.TypeReference);
      expect(typeArgument.target).toBe(typeParameter.symbolId);
    });

  }

  {

    const testFileContent = ts`
      export function sort<T extends Comparable<T>>(items: T[]): T[] {
        return items;
      }
      interface Comparable<T extends Comparable<T>> {
        compare(other: T): number;
      }
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "sort")!;
    const exportedFunction = getEntity(model, getSymbolId(ctx, symbol), EntityKind.Function);
    const typeParameter = getEntity(model, exportedFunction.signatures[0].typeParameters![0], EntityKind.TypeParameter);

    it("should support function type parameters that are constrained by a recursive type", () => {
      assert(typeParameter.constraint?.kind === TypeKind.TypeReference);
      expect(typeParameter.constraint.name).toBe("Comparable");
      const [typeArgument] = typeParameter.constraint.typeArguments!;
      assert(typeArgument.kind === TypeKind.TypeReference);
      expect(typeArgument.target).toBe(typeParameter.symbolId);
    });

  }

});
