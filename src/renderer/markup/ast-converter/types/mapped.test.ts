import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import {
  convertMappedTypeInline,
  convertMappedTypeMultiline
} from "unwritten:renderer:markup/ast-converter/types/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { renderNode } from "unwritten:renderer/markup/html/index";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { MappedType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.Mapped, () => {

  {

    const testFileContent = ts`
      export type Type = {
        readonly [K in "A" | "B"]?: string;
      };
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedTypeInline = convertMappedTypeInline(ctx, type as MappedType);
    const convertedTypeMultiline = convertMappedTypeMultiline(ctx, type as MappedType);

    it("should render the correct inline type", () => {
      expect(convertedTypeInline).toContain("mapped");
    });

    const [
      keyType,
      valueType
    ] = convertedTypeMultiline.children;

    const [
      inlineKeyType,
      multilineKeyType
    ] = keyType.children;

    const [
      inlineValueType,
      multilineValueType
    ] = valueType.children;

    it("should have an union type as key type", () => {
      const renderedKeyType = renderNode(ctx, inlineKeyType);
      expect(renderedKeyType).toContain("A");
      expect(renderedKeyType).toContain("|");
      expect(renderedKeyType).toContain("B");
    });

    it("should have a matching value type", () => {
      expect(inlineValueType).toContain("string");
    });

  }

});
