import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.NumberLiteral, () => {

  {

    const testFileContent = ts`
      export type BigIntLiteralType = 7n;
      export type BigIntLiteralTypeNegative = -7n;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const bigIntLiteralTypeAlias = exportedSymbols.find(s => s.name === "BigIntLiteralType")!;
    const bigIntLIteralTypeAliasNegative = getEntity(model, getSymbolId(ctx, bigIntLiteralTypeAlias), EntityKind.TypeAlias);

    const bigIntLiteralSymbol = exportedSymbols.find(s => s.name === "BigIntLiteralTypeNegative")!;
    const bigIntLiteralSymbolNegative = getEntity(model, getSymbolId(ctx, bigIntLiteralSymbol), EntityKind.TypeAlias);

    it("should be able to parse bigint literal types", () => {

      assert(bigIntLIteralTypeAliasNegative.type.kind === TypeKind.BigIntLiteral);
      expect(bigIntLIteralTypeAliasNegative.type.value).toBe(7n);

      assert(bigIntLiteralSymbolNegative.type.kind === TypeKind.BigIntLiteral);
      expect(bigIntLiteralSymbolNegative.type.value).toBe(-7n);

    });

  }

});
