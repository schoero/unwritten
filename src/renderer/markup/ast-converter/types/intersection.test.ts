import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import {
  convertIntersectionTypeInline,
  convertIntersectionTypeMultiline
} from "unwritten:renderer:markup/ast-converter/types/index";
import { renderNode } from "unwritten:renderer:markup/html/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { IntersectionType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.Intersection, () => {

  {

    const testFileContent = ts`
      export type Type = string & { prop: number };
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = resolveType(model, typeAliasEntity.type);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedInlineType = convertIntersectionTypeInline(ctx, type as IntersectionType);
    const convertedMultilineType = convertIntersectionTypeMultiline(ctx, type as IntersectionType);

    it("should render all intersection types as a list, because intersection types must always contain a non-primitive type.", () => {
      expect(renderNode(ctx, convertedInlineType)).toBe("intersection");
    });

    it("should render intersection types as a list", () => {
      expect(convertedMultilineType.children).toHaveLength(2);
      expect(renderNode(ctx, convertedMultilineType.children[0])).toContain("string");
      expect(renderNode(ctx, convertedMultilineType.children[1])).toContain("type literal");
    });

  }

});
