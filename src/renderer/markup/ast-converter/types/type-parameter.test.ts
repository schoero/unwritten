import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { convertTypeReferenceTypeInline } from "unwritten:renderer:markup/ast-converter/types/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { isAnchorNode } from "unwritten:renderer/markup/typeguards/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { TypeReferenceType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.TypeParameter, () => {

  {

    const testFileContent = ts`
      export type Type<T extends string> = T;
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);

    const ctx = createRenderContext(BuiltInRenderers.HTML, model);
    const convertedTypeReferenceType = convertTypeReferenceTypeInline(ctx, typeAliasEntity.type as TypeReferenceType);

    it("should have the correct name", () => {
      assert(Array.isArray(convertedTypeReferenceType));
      const [name] = convertedTypeReferenceType;
      assert(isAnchorNode(name));
      expect(name.name).toBe("T");
    });

  }

});
