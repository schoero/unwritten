import { assert, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


// https://github.com/microsoft/TypeScript/pull/21316

scope("Interpreter", TypeKind.Conditional, () => {

  {

    const testFileContent = ts`
      export type ConditionalTypeAlias<T extends "string" | "number"> = T extends "string" ? string : number;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const conditionalTypeAliasSymbol = exportedSymbols.find(s => s.name === "ConditionalTypeAlias")!;
    const conditionalTypeAlias = getEntity(model, getSymbolId(ctx, conditionalTypeAliasSymbol), EntityKind.TypeAlias);

    it("should be able to parse conditional types", () => {
      expect(conditionalTypeAlias.type.kind).toBe(TypeKind.Conditional);
    });

    it("should have a matching checkType", () => {
      assert(conditionalTypeAlias.type.kind === TypeKind.Conditional);
      assert(conditionalTypeAlias.type.checkType.kind === TypeKind.TypeReference);
      const checkType = resolveType(model, conditionalTypeAlias.type.checkType);
      assert(checkType.kind === TypeKind.TypeParameter);
      expect(checkType.constraint).toBeDefined();
      expect(resolveType(model, checkType.constraint!).kind).toBe(TypeKind.Union);
    });

    it("should have a matching extendsType", () => {
      assert(conditionalTypeAlias.type.kind === TypeKind.Conditional);
      expect(conditionalTypeAlias.type.extendsType.kind).toBe(TypeKind.StringLiteral);
    });

    it("should have a matching trueType", () => {
      assert(conditionalTypeAlias.type.kind === TypeKind.Conditional);
      expect(conditionalTypeAlias.type.trueType.kind).toBe(TypeKind.String);
    });

    it("should have a matching falseType", () => {
      assert(conditionalTypeAlias.type.kind === TypeKind.Conditional);
      expect(conditionalTypeAlias.type.falseType.kind).toBe(TypeKind.Number);
    });

  }

  {

    const testFileContent = ts`
      type ConditionalTypeAlias<T extends "string" | "number"> = T extends "string" ? string : number;
      export type TruthyConditionalTypeReference = ConditionalTypeAlias<"string">;
      export type FalsyConditionalTypeReference = ConditionalTypeAlias<"number">;
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const truthyConditionalTypeReferenceSymbol = exportedSymbols.find(s => s.name === "TruthyConditionalTypeReference")!;
    const truthyConditionalTypeReference = getEntity(model, getSymbolId(ctx, truthyConditionalTypeReferenceSymbol), EntityKind.TypeAlias);
    const falsyConditionalTypeReferenceSymbol = exportedSymbols.find(s => s.name === "FalsyConditionalTypeReference")!;
    const falsyConditionalTypeReference = getEntity(model, getSymbolId(ctx, falsyConditionalTypeReferenceSymbol), EntityKind.TypeAlias);

    it("should resolve the type of instantiated type references to a conditional type", () => {
      const resolvedType = resolveType(model, truthyConditionalTypeReference.type);
      const resolvedType2 = resolveType(model, falsyConditionalTypeReference.type);
      assert(truthyConditionalTypeReference.type.kind === TypeKind.TypeReference);
      expect(resolvedType).toBeDefined();
      expect(resolvedType.kind).toBe(TypeKind.String);

      assert(falsyConditionalTypeReference.type.kind === TypeKind.TypeReference);
      expect(resolvedType2).toBeDefined();
      expect(resolvedType2.kind).toBe(TypeKind.Number);
    });

  }

});
