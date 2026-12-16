import { expect, it } from "vitest";

import { getSymbolId } from "unwritten:interpreter:ast/shared/id";
import { EntityKind } from "unwritten:interpreter/enums/entity";
import {
  convertExportAssignmentEntityForDocumentation,
  convertExportAssignmentEntityForTableOfContents
} from "unwritten:renderer:markup/ast-converter/entities/index";
import {
  isAnchorNode,
  isMultilineNode,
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

import type { ConvertedObjectTypeMultiline } from "unwritten:renderer/markup/types-definitions/renderer";


scope("MarkupRenderer", EntityKind.Variable, () => {

  {

    const testFileContent = ts`
      /**
       * Export assignment description
       * 
       * @remarks Export assignment remarks
       * @example Export assignment example
       * @beta
       */
      export default {
        /**
         * Property description
         */
        test: 7
      }
    `;

    const { ctx: compilerContext, exportedSymbols, model } = compile(testFileContent);

    const symbol = exportedSymbols.find(s => s.name === "default")!;
    const exportAssignmentEntity = getEntity(model, getSymbolId(compilerContext, symbol), EntityKind.ExportAssignment);
    const ctx = createRenderContext(BuiltInRenderers.HTML, model);

    const convertedVariableForTableOfContents = convertExportAssignmentEntityForTableOfContents(ctx, exportAssignmentEntity);
    const convertedVariableForDocumentation = convertExportAssignmentEntityForDocumentation(ctx, exportAssignmentEntity);

    it("should have matching table of contents entry", () => {
      expect(isAnchorNode(convertedVariableForTableOfContents)).toBe(true);
      expect(convertedVariableForTableOfContents.children[0]).toBe("default");
    });

    assert(isAnchorNode(convertedVariableForTableOfContents), "Rendered variable for table of contents is not a link");

    const titleNode = convertedVariableForDocumentation.title;

    assert(isSectionNode(convertedVariableForDocumentation));
    assert(isTitleNode(titleNode));

    it("should have a matching documentation title", () => {
      expect(isTitleNode(titleNode)).toBe(true);
      expect(titleNode.title).toBe("default");
    });

    assert(isSectionNode(convertedVariableForDocumentation), "Rendered export assignment for documentation is not a section");
    assert(isTitleNode(titleNode), "Rendered export assignment for documentation is not a title");

    const [
      tags,
      position,
      description,
      remarks,
      example,
      see,
      type
    ] = titleNode.children;

    it("should have a position", () => {
      const renderedPosition = renderNode(ctx, position);
      expect(renderedPosition).toBeTruthy();
    });

    it("should have a jsdoc tag", () => {
      assert(isParagraphNode(tags));
      const renderedTags = renderNode(ctx, tags);
      expect(renderedTags).toContain("beta");
    });

    it("should have a matching description", () => {
      assert(isTitleNode(description));
      assert(isParagraphNode(description.children[0]));
      expect(description.children[0].children[0]).toBe("Export assignment description");
    });

    it("should have matching remarks", () => {
      assert(isTitleNode(remarks));
      assert(isParagraphNode(remarks.children[0]));
      expect(remarks.children[0].children[0]).toBe("Export assignment remarks");
    });

    it("should have a matching example", () => {
      assert(isTitleNode(example));
      assert(isParagraphNode(example.children[0]));
      expect(example.children[0].children[0]).toBe("Export assignment example");
    });

    it("should have a matching type", () => {

      assert(isTitleNode(type));

      const [inlineType, multilineType] = type.children;

      assert(isParagraphNode(inlineType));
      expect(inlineType.children).toContain("object");

      assert(isMultilineNode(multilineType));

      const [
        constructSignatureList,
        callSignatureList,
        propertyList
      ] = (multilineType as ConvertedObjectTypeMultiline).children;

      const property = propertyList.children[0];

      expect(property.children[0]).toContain("number");

    });

  }

});
