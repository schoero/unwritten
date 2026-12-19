/* eslint-disable eslint-plugin-typescript/naming-convention */
import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { isNamespaceEntity, isVariableEntity } from "unwritten:typeguards/entities";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", EntityKind.SourceFile, () => {

  {

    const testFileContent = ts`
      export type SomeTypeAlias = string;
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should be able to parse a source file", () => {
      expect(sourceFile.kind).toBe(EntityKind.SourceFile);
    });

  }

  {

    const testFileContent = ts`
      export type SomeTypeAlias = string;
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should have a matching kind", () => {
      expect(sourceFile.kind).toBe(EntityKind.SourceFile);
    });

    it("should have a matching id", () => {
      expect(sourceFile.symbolId).toBe(getSymbolId(ctx, fileSymbol));
    });

    it("should have a matching name", () => {
      expect(sourceFile.name).toBe("index.ts");
    });

    it("should have the right amount of types", () => {
      expect(sourceFile.exports).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      const test = "test";
      export default test;
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should not filter out default exports if they aren't exported as named exports", () => {
      expect(sourceFile.exports).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      export default () => {};
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should not filter out standalone default exports", () => {
      expect(sourceFile.exports).toHaveLength(1);
    });

  }

  {

    const otherFileContent = ts`
      export const test = "test" as const;
      export const test2 = "test2" as const;
    `;

    const testFileContent = ts`
      export * as other from "./other";
    `;

    const { ctx, fileSymbol, model } = compile({
      "/index.ts": testFileContent,
      "/other.ts": otherFileContent
    });

    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should be able to export other files as namespaces", () => {

      expect(sourceFile.exports).toHaveLength(1);

      const namespaceEntity = getEntity(model, sourceFile.exports[0].symbolId);
      assert(isNamespaceEntity(namespaceEntity));
      expect(namespaceEntity.name).toBe("other");

      expect(namespaceEntity.exports).toHaveLength(2);

    });

  }

  {

    const testFileContent = ts`
      const test = "test" as const
      export {
        test
      }
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should resolve export specifiers directly", () => {
      expect(sourceFile.exports).toHaveLength(1);
      const variableEntity = getEntity(model, sourceFile.exports[0].symbolId);
      assert(isVariableEntity(variableEntity));
      expect(variableEntity.type.kind).toBe(TypeKind.StringLiteral);
    });

  }

  {

    const testFileContent = ts`
      function impl(): void {}
      export { impl as renamed };
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should record the name an entity is exported as", () => {
      expect(sourceFile.exports).toHaveLength(1);
      expect(sourceFile.exports[0].name).toBe("renamed");
      expect(getEntity(model, sourceFile.exports[0].symbolId, EntityKind.Function).name).toBe("impl");
    });

  }

  {

    const otherFileContent = ts`
      export const test = "test" as const;
    `;

    const testFileContent = ts`
      import * as other from "./other";
      export { other };
    `;

    const { ctx, fileSymbols, model } = compile({
      "/index.ts": testFileContent,
      "/other.ts": otherFileContent
    });

    const [indexFile, otherFile] = fileSymbols.map(fileSymbol => getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile));

    it("should export an imported module as its source file under the exported name", () => {
      expect(indexFile.exports).toHaveLength(1);
      expect(indexFile.exports[0].name).toBe("other");
      expect(indexFile.exports[0].symbolId).toBe(otherFile.symbolId);
      expect(getEntity(model, indexFile.exports[0].symbolId).kind).toBe(EntityKind.SourceFile);
    });

  }

  {

    const testFileContent = ts`
      export const x = "x";
      export * as self from "./index";
    `;

    const { ctx, fileSymbol, model } = compile(testFileContent);
    const sourceFile = getEntity(model, getSymbolId(ctx, fileSymbol), EntityKind.SourceFile);

    it("should interpret modules that export themselves", () => {
      const selfRecord = sourceFile.exports.find(exportRecord => exportRecord.name === "self")!;
      const self = getEntity(model, selfRecord.symbolId, EntityKind.Namespace);
      expect(self.exports.map(exportRecord => exportRecord.name).sort()).toStrictEqual(["self", "x"]);
    });

  }

});
