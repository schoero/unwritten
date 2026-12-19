import { describe, expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { isVariableEntity } from "unwritten:typeguards/entities";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";

import { convertTextToAnchorId, getAnchorId, getAnchorLink, registerAnchor, unregisterAnchor } from "./registry";

import type { SymbolId } from "unwritten:interpreter:type-definitions/shared";


scope("Renderer", "Source registry", () => {

  describe("convertTextToAnchorId", () => {

    {

      it("should convert complex text to markdown compatible anchor ids", () => {
        {
          const testFunctionSignature = ts`
            testFunction()
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testfunction");
        }
        {
          const testFunctionSignature = ts`
            testFunction(param)
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testfunctionparam");
        }
        {
          const testFunctionSignature = ts`
            testFunction(param, param2)
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testfunctionparam-param2");
        }
        {
          const testFunctionSignature = ts`
            testFunction(param[, param2])
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testfunctionparam-param2");
        }
        {
          const testFunctionSignature = ts`
            testFunction<T>(param[, param2])
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testfunctiontparam-param2");
        }
        {
          const testFunctionSignature = ts`
            _privateFunction()
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("_privatefunction");
        }
        {
          const testFunctionSignature = ts`
            test&lt;T&gt;()
          `;
          const anchorId = convertTextToAnchorId(testFunctionSignature);
          expect(anchorId).toBe("testt");
        }
      });

    }

  });

  describe("linker", () => {

    {

      const testFileContent = ts`
        export const test = "test";
      `;

      const { ctx: compilerContext, exportedSymbols, fileSymbols, model } = compile(testFileContent);
      const symbol = exportedSymbols.find(symbol => symbol.name === "test");

      const variableEntity = getEntity(model, getSymbolId(compilerContext, symbol!), EntityKind.Variable);

      const ctx = createRenderContext(BuiltInRenderers.HTML, model);

      it("should create a simple anchor correctly", () => {

        const anchor = registerAnchor(
          ctx,
          "test",
          1 as SymbolId
        );

        const anchorText = getAnchorLink(ctx, anchor.ids);
        expect(anchorText).toBe("#test");

      });

      it("should not register the same anchor twice", () => {

        const anchor = registerAnchor(
          ctx,
          "test",
          1 as SymbolId
        );

        const anchorText = getAnchorLink(ctx, anchor.ids);
        expect(anchorText).toBe("#test");

      });

      it("should be possible to register the same anchor with multiple ids", () => {

        const anchor = registerAnchor(
          ctx,
          "test",
          [2 as SymbolId, 3 as SymbolId]
        );

        const anchorText = getAnchorLink(ctx, 2 as SymbolId);
        const anchorText2 = getAnchorLink(ctx, 3 as SymbolId);
        const anchorText3 = getAnchorLink(ctx, anchor.ids);

        expect(anchorText).toStrictEqual(anchorText2);
        expect(anchorText2).toStrictEqual(anchorText3);

      });

    }

    it("should handle multiple anchors with different ids but the same name correctly", () => {

      const testFileContent = ts`
        export const test = "normal variable";
        export namespace ns {
          export const test = "inside namespace";
        }
      `;

      const { ctx: compilerContext, exportedSymbols, fileSymbols, model } = compile(testFileContent);

      const variableSymbol = exportedSymbols.find(symbol => symbol.name === "test");
      const namespaceSymbol = exportedSymbols.find(symbol => symbol.name === "ns");

      const variableEntity = getEntity(model, getSymbolId(compilerContext, variableSymbol!), EntityKind.Variable);
      const namespaceEntity = getEntity(model, getSymbolId(compilerContext, namespaceSymbol!), EntityKind.Namespace);

      const namespaceVariableEntity = getEntity(model, namespaceEntity.exports[0].symbolId);

      assert(isVariableEntity(namespaceVariableEntity));

      const ctx = createRenderContext(BuiltInRenderers.HTML, model);

      const variableAnchor = registerAnchor(
        ctx,
        variableEntity.name,
        variableEntity.symbolId
      );
      const namespaceAnchor = registerAnchor(
        ctx,
        namespaceVariableEntity.name,
        namespaceVariableEntity.symbolId
      );

      const variableAnchorText = getAnchorLink(ctx, variableAnchor.ids);
      const namespaceAnchorText = getAnchorLink(ctx, namespaceAnchor.ids);

      expect(variableAnchorText).toBe("#test");
      expect(namespaceAnchorText).toBe("#test-1");

    });

    it("should prefer the anchor of the given name if an id is registered under several names", () => {

      const ctx = createRenderContext(BuiltInRenderers.HTML);

      registerAnchor(ctx, "Derived.method()", 1 as SymbolId);
      registerAnchor(ctx, "Base.method()", 1 as SymbolId);

      expect(getAnchorLink(ctx, 1 as SymbolId)).toBe("#derivedmethod");
      expect(getAnchorLink(ctx, 1 as SymbolId, "Derived.method()")).toBe("#derivedmethod");
      expect(getAnchorLink(ctx, 1 as SymbolId, "Base.method()")).toBe("#basemethod");
      expect(getAnchorId(ctx, 1 as SymbolId, "Base.method()")).toBe("basemethod");

      unregisterAnchor(ctx, 1 as SymbolId, "Base.method()");

      expect(getAnchorLink(ctx, 1 as SymbolId, "Derived.method()")).toBe("#derivedmethod");
      expect(getAnchorLink(ctx, 1 as SymbolId, "Base.method()")).toBe("#derivedmethod");

    });

  });

});
