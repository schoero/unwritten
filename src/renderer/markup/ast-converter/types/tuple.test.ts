import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { convertTupleTypeMultiline } from "unwritten:renderer:markup/ast-converter/types/index";
import { renderNode } from "unwritten:renderer:markup/html/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { TupleType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.Tuple, () => {

  {

    const testFileContent = ts`
      export type Type = [string, number];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertTupleTypeMultiline(ctx, type as TupleType);

    it("should render multiple tuple type members correctly", () => {
      expect(convertedType.children).toHaveLength(2);
      expect(renderNode(ctx, convertedType.children[0])).toContain("string");
      expect(renderNode(ctx, convertedType.children[1])).toContain("number");
    });

  }

  {

    const testFileContent = ts`
      export type Type = [first: string, second: number];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertTupleTypeMultiline(ctx, type as TupleType);

    it("should be able to render tuple type members with labels", () => {
      expect(convertedType.children).toHaveLength(2);
      expect(renderNode(ctx, convertedType.children[0])).toContain("first string");
      expect(renderNode(ctx, convertedType.children[1])).toContain("second number");
    });

  }

  {

    const testFileContent = ts`
      export type Type = [string, number?];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertTupleTypeMultiline(ctx, type as TupleType);

    it("should be able to render optional tuple type members", () => {
      expect(convertedType.children).toHaveLength(2);
      expect(renderNode(ctx, convertedType.children[0])).toContain("string");
      expect(renderNode(ctx, convertedType.children[1])).toContain("number optional");
    });

  }

  {

    const testFileContent = ts`
      export type Type = [string, ...number[]];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertTupleTypeMultiline(ctx, type as TupleType);

    it("should be able to render rest tuple type members", () => {
      expect(convertedType.children).toHaveLength(2);
      expect(renderNode(ctx, convertedType.children[0])).toContain("string");
      expect(renderNode(ctx, convertedType.children[1])).toContain("number rest");
    });

  }

});
