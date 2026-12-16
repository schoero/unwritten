import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { convertType } from "unwritten:renderer/markup/ast-converter/shared/type";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", TypeKind.IndexedAccess, () => {

  {

    const testFileContent = ts`
      type Prop = string;
      type Type = { prop: Prop; };
      export type IndexedAccessType = Type["prop"];
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "IndexedAccessType")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = typeAliasEntity.type;
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const { inlineType, multilineType } = convertType(ctx, type);

    it("should render the resulting type", () => {
      expect(inlineType).toBe("string");
    });

  }

});
