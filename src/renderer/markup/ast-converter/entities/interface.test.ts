import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import { TypeKind } from "unwritten:interpreter/enums/type";
import {
  convertInterfaceEntityForDocumentation,
  convertInterfaceEntityForTableOfContents
} from "unwritten:renderer:markup/ast-converter/entities/index";
import {
  isAnchorNode,
  isInlineTitleNode,
  isListNode,
  isParagraphNode,
  isSectionNode,
  isTitleNode
} from "unwritten:renderer:markup/typeguards/renderer";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { renderNode } from "unwritten:renderer/index";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { assert } from "unwritten:utils/general";
import { getEntity } from "unwritten:utils/model";
import { ts } from "unwritten:utils/template";


scope("MarkupRenderer", TypeKind.Interface, () => {

  {

    const testFileContent = ts`
      export interface Interface {
        (): void;
        new (): void;
        method(a: number): void;
        method(a: string): void;
        prop: string;
        funcProp: () => void;
        get getter(): string;
        set setter(value: string);
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedInterfaceForTableOfContents = convertInterfaceEntityForTableOfContents(ctx, interfaceEntity);
    const convertedInterfaceForDocumentation = convertInterfaceEntityForDocumentation(ctx, interfaceEntity);

    const titleNode = convertedInterfaceForDocumentation.title;

    assert(isSectionNode(convertedInterfaceForDocumentation));
    assert(isTitleNode(titleNode));

    const [
      tags,
      position,
      typeParameters,
      description,
      remarks,
      example,
      see,
      constructSignatures,
      callSignatures,
      properties,
      methods,
      setters,
      getters
    ] = titleNode.children;

    it("should have matching interface name", () => {
      assert(isAnchorNode(convertedInterfaceForTableOfContents));
      expect(convertedInterfaceForTableOfContents.children[0]).toBe("Interface");
      expect(titleNode.title).toBe("Interface");
    });

    it("should have a position", () => {
      const renderedPosition = renderNode(ctx, position);
      expect(renderedPosition).toBeTruthy();
    });

    it("should have no tags", () => {
      expect(tags).toBeFalsy();
    });

    it("should have one construct signature", () => {
      expect(constructSignatures.children).toHaveLength(1);
    });

    it("should have one call signature", () => {
      expect(callSignatures.children).toHaveLength(1);
    });

    it("should have two properties", () => {
      expect(properties.children).toHaveLength(2);
    });

    it("should have one method signature", () => {
      expect(methods.children).toHaveLength(2);
    });

    it("should have one setter signature", () => {
      expect(setters.children).toHaveLength(1);
    });

    it("should have one getter signature", () => {
      expect(getters.children).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      /**
       * Interface description
       *
       * @example Interface example
       * @remarks Interface remarks
       * @beta
       * @deprecated Interface Deprecation message
       */
      export interface Interface {
        /**
         * Call signature description
         *
         * @example Call signature example
         * @remarks Call signature remarks
         * @beta
         * @throws Call signature throws
         * @deprecated Call signature deprecation message
         */
        (): void;
        new (): void;
        funcProp: () => void;
        get getter(): string;
        method(a: number): void;
        method(a: string): void;
        /**
         * Property description
         *
         * @example Property example
         * @remarks Property remarks
         * @beta
         * @deprecated Property deprecation message
         */
        prop: string;
        /**
         * Event description
         * @remarks Event remarks
         * @example Event example
         * @eventProperty
         */
        event: string;
        set setter(value: string);
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedInterfaceForDocumentation = convertInterfaceEntityForDocumentation(ctx, interfaceEntity);

    const titleNode = convertedInterfaceForDocumentation.title;

    assert(isSectionNode(convertedInterfaceForDocumentation));
    assert(isTitleNode(titleNode));

    const [
      interfaceTags,
      interfacePosition,
      interfaceTypeParameters,
      interfaceDescription,
      interfaceRemarks,
      interfaceExample,
      interfaceSee,
      constructSignatures,
      callSignatures,
      properties,
      methods,
      setters,
      getters,
      events
    ] = titleNode.children;

    const [
      callSignatureSignature,
      callSignatureTypeParameters,
      callSignatureParameters,
      callSignatureReturnType,
      callSignatureThrows,
      callSignatureRemarks,
      callSignatureExample
    ] = callSignatures.children[0].children;

    const [
      propertySignature,
      propertyRemarks,
      propertyExample,
      propertySee,
      propertyType
    ] = properties.children[1].children;

    const [
      eventSignature,
      eventRemarks,
      eventExample
    ] = events.children[0].children;

    it("should have a matching interface description", () => {
      assert(isTitleNode(interfaceDescription));
      expect(interfaceDescription.children[0].children[0]).toBe("Interface description");
    });

    it("should have a matching interface remarks", () => {
      assert(isTitleNode(interfaceRemarks));
      expect(interfaceRemarks.children[0].children[0]).toBe("Interface remarks");
    });

    it("should have a matching interface example", () => {
      assert(isTitleNode(interfaceExample));
      expect(interfaceExample.children[0].children[0]).toBe("Interface example");
    });

    it("should have a interface position", () => {
      const renderedInterfacePosition = renderNode(ctx, interfacePosition);
      expect(renderedInterfacePosition).toBeTruthy();
    });

    it("should have a interface tags", () => {
      assert(isParagraphNode(interfaceTags));
      const renderedTags = renderNode(ctx, interfaceTags);
      expect(renderedTags).toContain("beta");
      expect(renderedTags).toContain("deprecated");
    });

    it("should have a matching call signature throws", () => {
      assert(isInlineTitleNode(callSignatureThrows));
      assert(isListNode(callSignatureThrows.children[0]));
      expect(renderNode(ctx, callSignatureThrows.children[0])).toContain("Call signature throws");
    });

    it("should have a matching call signature description", () => {
      expect(renderNode(ctx, callSignatureSignature)).toContain("Call signature description");
    });

    it("should have a matching call signature remarks", () => {
      assert(isInlineTitleNode(callSignatureRemarks));
      expect(renderNode(ctx, callSignatureRemarks.children[0])).toContain("Call signature remarks");
    });

    it("should have a matching call signature example", () => {
      assert(isInlineTitleNode(callSignatureExample));
      expect(renderNode(ctx, callSignatureExample.children[0])).toContain("Call signature example");
    });

    it("should have a matching property description", () => {
      expect(renderNode(ctx, propertySignature)).toContain("Property description");
    });

    it("should have a matching property remarks", () => {
      assert(isInlineTitleNode(propertyRemarks));
      expect(renderNode(ctx, propertyRemarks.children[0])).toContain("Property remarks");
    });

    it("should have a matching property example", () => {
      assert(isInlineTitleNode(propertyExample));
      expect(renderNode(ctx, propertyExample.children[0])).toContain("Property example");
    });

    it("should have a property tags", () => {
      expect(renderNode(ctx, propertySignature)).toContain("beta");
      expect(renderNode(ctx, propertySignature)).toContain("deprecated");
    });

    it("should have a matching event description", () => {
      expect(renderNode(ctx, eventSignature)).toContain("Event description");
    });

    it("should have a matching event remarks", () => {
      assert(isInlineTitleNode(eventRemarks));
      expect(renderNode(ctx, eventRemarks.children[0])).toContain("Event remarks");
    });

    it("should have a matching event example", () => {
      assert(isInlineTitleNode(eventExample));
      expect(renderNode(ctx, eventExample.children[0])).toContain("Event example");
    });

  }

  {

    const testFileContent = ts`
      export interface Interface {
        (a: string): void;
        (b: string): void;
        new (c: string): void;
        new (d: string): void;
        first(e: string): void;
        first(f: string): void;
        second(): void;
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);

    const { title } = convertInterfaceEntityForDocumentation(ctx, interfaceEntity);
    assert(isTitleNode(title));

    const constructSignatures = title.children[7];
    const callSignatures = title.children[8];
    const methods = title.children[10];

    const renderSignatures = (list: typeof methods) => list.children.map(signature => renderNode(ctx, signature.children[0]));

    it("should distinguish construct signatures from call signatures", () => {
      expect(renderSignatures(constructSignatures)).toStrictEqual(["new (c)", "new (d)"]);
      expect(renderSignatures(callSignatures)).toStrictEqual(["(a)", "(b)"]);
    });

    it("should render overloads in the order of their declaration", () => {
      expect(renderSignatures(methods)).toStrictEqual(["first(e)", "first(f)", "second()"]);
    });

  }

  {

    const testFileContent = ts`
      export interface Interface {
        new (a: string): Interface;
        constructor(b: string): void;
        method(c: string): void;
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "Interface")!;
    const interfaceEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.Interface);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);

    const { title } = convertInterfaceEntityForDocumentation(ctx, interfaceEntity);
    assert(isTitleNode(title));

    const constructSignatures = title.children[7];
    const methods = title.children[10];

    const renderSignatures = (list: typeof methods) => list.children.map(signature => renderNode(ctx, signature.children[0]));

    it("should not render a method named `constructor` as a construct signature", () => {
      expect(renderSignatures(constructSignatures)).toStrictEqual(["new (a)"]);
      expect(renderSignatures(methods)).toStrictEqual(["constructor(b)", "method(c)"]);
    });

  }

});
