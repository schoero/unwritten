import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import {
  convertObjectTypeMultiline,
  convertTypeLiteralTypeMultiline
} from "unwritten:renderer:markup/ast-converter/types/index";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { renderNode } from "unwritten:renderer/index";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { getEntity, resolveType } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import type { ObjectType, TypeLiteralType } from "unwritten:interpreter:type-definitions/types";


scope("MarkupRenderer", TypeKind.Object, () => {

  {

    const testFileContent = ts`
      class BaseClass {
        public instanceProperty: string | undefined;
        public static staticProperty: string | undefined;
        public method(): void {}
        public get getter(): string { return ""; }
        public set setter(value: string) {}
      }
      export class Class extends BaseClass {
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Class")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Class);
    const type = resolveType(model, typeAliasEntity.heritage!.instanceType);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertObjectTypeMultiline(ctx, type as ObjectType);

    const [
      constructSignatures,
      callSignatures,
      properties,
      methods,
      setters,
      getters
    ] = convertedType.children;

    it("should have one matching property", () => {
      expect(properties.children).toHaveLength(1);
      expect(renderNode(ctx, properties.children[0])).toContain("instanceProperty");
    });

    it("should have one matching method", () => {
      expect(renderNode(ctx, methods.children[0])).toContain("method()");
    });

    it("should have one matching setter", () => {
      expect(renderNode(ctx, setters.children[0])).toContain("setter(value)");
    });

    it("should have one matching getter", () => {
      expect(renderNode(ctx, getters.children[0])).toContain("getter()");
    });

  }

  {

    const testFileContent = ts`
      export type Type = {
        new (): {};
        (): boolean;
        prop: string;
        funcProp: () => void;
        method(): void;
        get getter(): string;
        set setter(value: string);
      };
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Type")!;
    const typeAliasEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.TypeAlias);
    const type = resolveType(model, typeAliasEntity.type);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedType = convertTypeLiteralTypeMultiline(ctx, type as TypeLiteralType);

    const [
      constructSignatures,
      callSignatures,
      properties,
      methods,
      setters,
      getters
    ] = convertedType.children;

    it("should have one construct signature", () => {
      expect(constructSignatures.children).toHaveLength(1);
    });

    it("should have one call signature", () => {
      expect(callSignatures.children).toHaveLength(1);
    });

    it("should have two properties", () => {
      expect(properties.children).toHaveLength(2);
    });

    it("should have one method", () => {
      expect(methods.children).toHaveLength(1);
    });

    it("should have one getter", () => {
      expect(getters.children).toHaveLength(1);
    });

    it("should have one setter", () => {
      expect(setters.children).toHaveLength(1);
    });

  }

});
