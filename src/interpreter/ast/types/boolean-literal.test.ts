import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.BooleanLiteral, () => {

  {

    const testFileContent = ts`
      export type BooleanLiteralType = true;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "BooleanLiteralType")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse boolean literal types", () => {
      assert(exportedTypeAlias.type.kind === TypeKind.BooleanLiteral);
      expect(exportedTypeAlias.type.value).toBe(true);
    });

  }

});
