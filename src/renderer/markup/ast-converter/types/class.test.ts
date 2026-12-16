import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { convertClassTypeInline } from "unwritten:renderer:markup/ast-converter/types/index";
import { renderNode } from "unwritten:renderer:markup/html/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { isTypeReferenceType } from "unwritten:typeguards/types";
import { assert } from "unwritten:utils/general";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { ClassType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.Class, () => {

  {

    const testFileContent = ts`
      class Class {
      }
      export type Type = InstanceType<typeof Class>;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    assert(isTypeReferenceType(typeAliasEntity.type));

    const type = resolveType(model, typeAliasEntity.type);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertClassTypeInline(ctx, type as ClassType);
    const renderedType = renderNode(ctx, convertedType);

    it("should render the name of the class", () => {
      expect(renderedType).toBe("Class");
    });

  }

});
