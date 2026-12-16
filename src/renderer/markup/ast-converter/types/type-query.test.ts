import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertTypeQueryTypeInline } from "unwritten:renderer/markup/ast-converter/types/type-query";
import { isAnchorNode } from "unwritten:renderer/markup/typeguards/renderer";
import { createRenderContext } from "unwritten:root:tests/utils/context";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isTypeQueryType } from "unwritten:typeguards/types";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", TypeKind.TypeQuery, () => {

  {

    const testFileContent = ts`
      export const test = 7;
      export type TypeQuery = typeof test;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const typeQueryTargetSymbol = exportedSymbols.find(s => s.name === "test")!;
    const typeQueryTarget = getEntity(model, getSymbolId(compilerContext, typeQueryTargetSymbol), EntityKind.Variable);
    const typeQuerySymbol = exportedSymbols.find(s => s.name === "TypeQuery")!;
    const typeQueryTypeAlias = getEntity(model, getSymbolId(compilerContext, typeQuerySymbol), EntityKind.TypeAlias);

    assert(isTypeQueryType(typeQueryTypeAlias.type));

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);
    const convertedTypeQueryType = convertTypeQueryTypeInline(ctx, typeQueryTypeAlias.type);

    assert(Array.isArray(convertedTypeQueryType));

    const [typeofKeyword, space, condition, typeArguments] = convertedTypeQueryType;

    it("should have the correct name", () => {
      assert(isAnchorNode(condition));
      expect(condition.name).toBe("test");
    });

  }

  {

    const testFileContent = ts`
      export function test<T extends string>(param: T): void {}
      export type TypeQuery = typeof test<"test">;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const typeQueryTargetSymbol = exportedSymbols.find(s => s.name === "test")!;
    const typeQueryTarget = getEntity(model, getSymbolId(compilerContext, typeQueryTargetSymbol), EntityKind.Function);
    const typeQuerySymbol = exportedSymbols.find(s => s.name === "TypeQuery")!;
    const typeQueryTypeAlias = getEntity(model, getSymbolId(compilerContext, typeQuerySymbol), EntityKind.TypeAlias);

    assert(isTypeQueryType(typeQueryTypeAlias.type));

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);
    const convertedTypeQueryType = convertTypeQueryTypeInline(ctx, typeQueryTypeAlias.type);

    assert(Array.isArray(convertedTypeQueryType));

    const [typeofKeyword, space, condition, typeArguments] = convertedTypeQueryType;

    it("should render type arguments", () => {
      assert(Array.isArray(typeArguments));
      assert(typeArguments.length === 3);
      assert(Array.isArray(typeArguments[1]));

      const [openBracket, [typeArgument], closeBracket] = typeArguments;

      assert(Array.isArray(typeArgument));
      assert(typeArgument.length === 3);

      const [openQuote, typeArgumentValue, closeQuote] = typeArgument;
      expect(typeArgumentValue).toBe("test");
    });

  }

  {

    const testFileContent = ts`
      export function test<T extends string>(param: T): void {}
      type Aliased = "aliased";
      export type TypeQuery = typeof test<Aliased>;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const typeQueryTargetSymbol = exportedSymbols.find(s => s.name === "test")!;
    const typeQueryTarget = getEntity(model, getSymbolId(compilerContext, typeQueryTargetSymbol), EntityKind.Function);
    const typeQuerySymbol = exportedSymbols.find(s => s.name === "TypeQuery")!;
    const typeQueryTypeAlias = getEntity(model, getSymbolId(compilerContext, typeQuerySymbol), EntityKind.TypeAlias);

    assert(isTypeQueryType(typeQueryTypeAlias.type));

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);
    const convertedTypeQueryType = convertTypeQueryTypeInline(ctx, typeQueryTypeAlias.type);

    assert(Array.isArray(convertedTypeQueryType));

    const [typeofKeyword, space, condition, typeArguments] = convertedTypeQueryType;

    it("should link to aliased type arguments", () => {
      assert(Array.isArray(typeArguments));
      assert(typeArguments.length === 3);
      assert(Array.isArray(typeArguments[1]));

      const [openBracket, [typeArgument], closeBracket] = typeArguments;

      assert(Array.isArray(typeArgument));
      const [typeArgumentName] = typeArgument;

      assert(isAnchorNode(typeArgumentName));
      expect(typeArgumentName.name).toBe("Aliased");
    });

  }

});
