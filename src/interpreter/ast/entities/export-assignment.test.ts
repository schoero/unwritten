import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isExportAssignmentEntity } from "unwritten:typeguards/entities";
import { isJSDocText } from "unwritten:typeguards/jsdoc";
import { assert } from "unwritten:utils/general";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", "Export assignment", () => {

  {

    const testFileContent = ts`
      /**
       * Export assignment description
       * @example Export assignment example
       * @deprecated
       * @beta
       */
      export default () => {};
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);
    const exportAssignmentSymbol = exportedSymbols.find(s => s.name === "default")!;
    const exportAssignmentEntity = getEntity(model, getSymbolId(ctx, exportAssignmentSymbol), EntityKind.ExportAssignment);

    it("should be able to interpret esm export expressions", () => {
      expect(resolveType(model, exportAssignmentEntity.type).kind).toBe(TypeKind.Function);
    });

    it("should have a matching description", () => {
      expect(exportAssignmentEntity.description).toHaveLength(1);
      {
        const jsdocText = exportAssignmentEntity.description![0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Export assignment description");
      }
    });

    it("should have a matching example", () => {
      expect(exportAssignmentEntity.example).toHaveLength(1);
      {
        const jsdocText = exportAssignmentEntity.example![0].content[0];
        assert(isJSDocText(jsdocText));
        expect(jsdocText.text).toBe("Export assignment example");
      }
    });

    it("should be have matching jsdoc tags", () => {
      assert(isExportAssignmentEntity(exportAssignmentEntity));
      expect(exportAssignmentEntity).toHaveProperty("deprecated");
      expect(exportAssignmentEntity).toHaveProperty("beta");
    });

  }

  {

    const testFileContent = ts`
      export default {
        test: "test"
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);
    const exportAssignmentSymbol = exportedSymbols.find(s => s.name === "default")!;
    const exportAssignmentEntity = getEntity(model, getSymbolId(ctx, exportAssignmentSymbol), EntityKind.ExportAssignment);

    it("should be able to interpret esm export expressions", () => {
      expect(resolveType(model, exportAssignmentEntity.type).kind).toBe(TypeKind.ObjectLiteral);
    });

  }

  {

    const testFileContent = ts`
      export default "test" as const
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);
    const exportAssignmentSymbol = exportedSymbols.find(s => s.name === "default")!;
    const exportAssignmentEntity = getEntity(model, getSymbolId(ctx, exportAssignmentSymbol), EntityKind.ExportAssignment);

    it("should be able to interpret as const assertions", () => {
      expect(exportAssignmentEntity.type.kind).toBe(TypeKind.StringLiteral);
    });

  }

});
