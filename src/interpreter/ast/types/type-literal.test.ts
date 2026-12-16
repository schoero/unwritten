import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import { compile } from "unwritten:tests:utils/compile";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntities, getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("Interpreter", TypeKind.TypeLiteral, () => {

  {

    const testFileContent = ts`
      export type TypeLiteral = {
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "TypeLiteral")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    it("should be able to parse type literals", () => {
      expect(exportedTypeAlias.type.kind).toBe(TypeKind.TypeLiteral);
    });

  }

  {

    const testFileContent = ts`
      export type TypeLiteral = {
        new (): {};
        (): boolean;
        prop: string;
        funcProp: () => void;
        method(): void;  
        get getter(): string;
        set setter(value: string);
      };
    `;

    const { ctx, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "TypeLiteral")!;
    const exportedTypeAlias = getEntity(model, getSymbolId(ctx, symbol), EntityKind.TypeAlias);

    assert(exportedTypeAlias.type.kind === TypeKind.TypeLiteral);

    const typeLiteral = exportedTypeAlias.type;


    it("should be able to handle construct signatures", () => {
      expect(typeLiteral.constructSignatures).toHaveLength(1);
    });

    it("should be able to handle call signatures", () => {
      expect(typeLiteral.callSignatures).toHaveLength(1);
    });

    it("should be able to handle properties", () => {
      expect(typeLiteral.properties).toHaveLength(2);
    });

    it("should be able to handle methods", () => {
      expect(typeLiteral.methods).toHaveLength(1);
    });

    it("should differentiate between methods and function properties", () => {
      expect(getEntities(model, typeLiteral.methods, EntityKind.Method).find(m => m.name === "method")).toBeDefined();
      expect(getEntities(model, typeLiteral.properties, EntityKind.Property).find(p => p.name === "funcProp")).toBeDefined();
    });

    it("should be able to handle getters", () => {
      expect(getEntities(model, typeLiteral.accessors, EntityKind.Accessor).filter(accessor => accessor.getter)).toHaveLength(1);
    });

    it("should be able to handle setters", () => {
      expect(getEntities(model, typeLiteral.accessors, EntityKind.Accessor).filter(accessor => accessor.setter)).toHaveLength(1);
    });

  }

});
