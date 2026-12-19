import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.TypeParameter, () => {

  {

    const testFileContent = ts`
      export type GenericTypeAlias<T> = T;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "GenericTypeAlias")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse type parameter types", () => {
      const resolvedType = resolveType(model, exportedTypeAlias.type);
      assert(exportedTypeAlias.type.kind === TypeKind.TypeReference);
      expect(exportedTypeAlias.typeParameters).toHaveLength(1);
      expect(resolvedType).toBeDefined();
      assert(resolvedType.kind === TypeKind.TypeParameter);
      expect(resolvedType.name).toBe("T");
    });

  }

});
