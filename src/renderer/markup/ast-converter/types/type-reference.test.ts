/* eslint-disable eslint-plugin-typescript/naming-convention */
import { expect, it } from "vitest";

import { TypeKind } from "unwritten:interpreter/enums/type";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { ts } from "unwritten:utils/template";

import type { Config } from "unwritten:type-definitions/config";


function extractTypeOfRenderedContent(typeName: string, content: string) {

  const lines = content.split("\n");
  const start = lines.findIndex(line => line.match(new RegExp(`^#{1,6} ${typeName}`)));
  const type = lines.findIndex((line, index) => index > start && line.match(new RegExp("^#{1,6} Type")));
  const end = lines.findIndex((line, index) => index > type && line.match(new RegExp("^(---|#{1,6})")));
  const inlineType = lines[type + 2];
  const multilineType = lines.slice(type + 4, end).join("\n");

  return {
    inlineType,
    multilineType: multilineType.trim() === ""
      ? undefined
      : multilineType
  };
}

function extractSection(title: string, content: string) {
  const lines = content.split("\n");
  const start = lines.findIndex(line => line.match(new RegExp(`^#{1,6} ${title}$`)));
  const end = lines.findIndex((line, index) => index > start && line.match(new RegExp("^---")));
  return start === -1 ? undefined : lines.slice(start, end === -1 ? undefined : end).join("\n");
}

function renderMarkdown(code: Parameters<typeof compile>[0], config?: Config) {
  const { model } = compile(code, undefined, config);
  const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
  return Object.values(ctx.renderer.render(ctx, model));
}

scope("MarkupRenderer", TypeKind.TypeReference, () => {

  {

    const testFileContent = ts`
      type StringType = string;
      interface Interface {
        prop: string;
      }
      export type PrimitiveType = StringType;
      export type ObjectType = Interface;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render a link to the referenced type, if the target symbol is not exported", () => {
      expect(extractTypeOfRenderedContent("PrimitiveType", content).inlineType).toContain("[StringType](#stringtype)");
      expect(extractTypeOfRenderedContent("ObjectType", content).inlineType).toContain("[Interface](#interface)");
      expect(extractTypeOfRenderedContent("ObjectType", content).multilineType).toBeUndefined();
    });

    it("should document types that are not exported as internal", () => {
      expect(extractSection("Interface", content)).toContain("internal");
      expect(extractSection("Interface", content)).toContain("prop string");
      expect(extractSection("StringType", content)).toContain("internal");
    });

  }

  {

    const testFileContent = ts`
      export type StringType = string;
      export interface Interface {
        prop: string;
      }
      export type PrimitiveType = StringType;
      export type ObjectType = Interface;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render a link to the referenced target, if the target symbol is exported", () => {
      expect(extractTypeOfRenderedContent("PrimitiveType", content).inlineType).toContain("[StringType]");
      expect(extractTypeOfRenderedContent("ObjectType", content).inlineType).toContain("[Interface]");
      expect(extractTypeOfRenderedContent("ObjectType", content).multilineType).toBeUndefined();
    });

    it("should not mark exported types as internal", () => {
      expect(extractSection("Interface", content)).not.toContain("internal");
    });

  }

  {

    const typesModule = ts`
      export interface Test {
        a: string;
      }
    `;

    const indexModule = ts`
      import { Test } from "./types";
      export const test: Test = {
        a: "test"
      }
    `;

    const [indexContent] = renderMarkdown({
      "/index.ts": indexModule,
      "/types.ts": typesModule
    });

    it("should render a link to the referenced in another file target, if the target symbol is exported", () => {
      expect(extractTypeOfRenderedContent("test", indexContent).inlineType).toContain("[Test](./types.md#test)");
    });

    it("should not document a type as internal that another entry file exports", () => {
      expect(extractSection("Test", indexContent)).toBeUndefined();
    });

  }

  {

    const indexModule = ts`
      interface Shared {
        a: string;
      }
      export const first: Shared = { a: "first" };
    `;

    const secondModule = ts`
      import { first } from "./index";
      export const second = first;
    `;

    const [firstContent, secondContent] = renderMarkdown({
      "/index.ts": indexModule,
      "/second.ts": secondModule
    });

    it("should document a non-exported type in every file that references it and link to its own section", () => {
      expect(extractTypeOfRenderedContent("first", firstContent).inlineType).toContain("[Shared](#shared)");
      expect(extractTypeOfRenderedContent("second", secondContent).inlineType).toContain("[Shared](#shared)");
      expect(extractSection("Shared", firstContent)).toContain("internal");
      expect(extractSection("Shared", secondContent)).toContain("internal");
    });

  }

  {

    const testFileContent = ts`
      export interface Interface<T> {
        prop: T;
      }

      type Internal = "internal";
      export type Exported = "exported"

      export type DirectGenericType = Interface<"direct">;
      export type InternalGenericType = Interface<Internal>;
      export type ExportedGenericType = Interface<Exported>;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render type arguments", () => {
      expect(extractTypeOfRenderedContent("DirectGenericType", content).inlineType).toContain("\"direct\"");
      expect(extractTypeOfRenderedContent("InternalGenericType", content).inlineType).toContain("<[Internal](#internal)>");
      expect(extractTypeOfRenderedContent("ExportedGenericType", content).inlineType).toContain("<[Exported](#exported)>");
    });

  }

  {

    const testFileContent = ts`
      interface Node {
        next?: Node;
        value: string;
      }
      export type List = Node;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should document a recursive non-exported type once and link to itself", () => {
      expect(content.match(/^### Node$/gm)).toHaveLength(1);
      expect(extractSection("Node", content)).toContain("next [Node](#node)");
    });

  }

  {

    const testFileContent = ts`
      export interface InterfaceA {
        b: InterfaceB;
      }
      interface InterfaceB {
        a: InterfaceA;
      }
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should document interfaces that refer to each other once and link between them", () => {
      expect(content.match(/^### Interface[AB]$/gm)).toHaveLength(2);
      expect(extractSection("InterfaceA", content)).toContain("b [InterfaceB](#interfaceb)");
      expect(extractSection("InterfaceB", content)).toContain("a [InterfaceA](#interfacea)");
    });

  }

  {

    const testFileContent = ts`
      interface Hidden {
        value: string;
      }
      export class Exported {
        private hidden?: Hidden;
        public visible: string = "";
      }
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should not document types that only hidden members reference", () => {
      expect(extractSection("Hidden", content)).toBeUndefined();
    });

  }

  {

    const testFileContent = ts`
      /** @internal */
      interface Hidden {
        value: string;
      }
      /** @internal */
      export interface ExportedHidden {
        value: string;
      }
      export type Exported = Hidden;
      export type ExportedFromHidden = ExportedHidden;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should not document types that are tagged as internal, but write them out where they are used", () => {
      expect(extractSection("Hidden", content)).toBeUndefined();
      expect(extractTypeOfRenderedContent("Exported", content).inlineType.trim()).toBe("Hidden");
      expect(extractTypeOfRenderedContent("Exported", content).multilineType).toContain("value string");
    });

    it("should write out exported types that are tagged as internal where they are used", () => {
      expect(extractSection("ExportedHidden", content)).toBeUndefined();
      expect(extractTypeOfRenderedContent("ExportedFromHidden", content).inlineType.trim()).toBe("ExportedHidden");
      expect(extractTypeOfRenderedContent("ExportedFromHidden", content).multilineType).toContain("value string");
    });

    const { model } = compile(testFileContent);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
    ctx.config.renderConfig.markdown.renderInternalEntities = true;
    const [contentWithInternal] = Object.values(ctx.renderer.render(ctx, model));

    it("should link to types that are tagged as internal if internal entities are rendered", () => {
      expect(extractSection("Hidden", contentWithInternal)).toContain("value string");
      expect(extractTypeOfRenderedContent("Exported", contentWithInternal).inlineType).toContain("[Hidden](#hidden)");
      expect(extractTypeOfRenderedContent("Exported", contentWithInternal).multilineType).toBeUndefined();
    });

  }

  {

    const testFileContent = ts`
      interface Foo {
        value: string;
      }
      export type Optional = Partial<Foo>;
      export type Async = Promise<Foo>;
    `;

    const { model } = compile(testFileContent);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
    ctx.config.externalTypes = { Promise: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise" };
    const [content] = Object.values(ctx.renderer.render(ctx, model));

    it("should expand library types", () => {
      expect(extractTypeOfRenderedContent("Optional", content).inlineType).toContain("Partial<[Foo](#foo)>");
      expect(extractTypeOfRenderedContent("Optional", content).multilineType).toContain("value string");
    });

    it("should link excluded library types to their external documentation", () => {
      expect(extractTypeOfRenderedContent("Async", content).inlineType).toContain("[Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)<[Foo](#foo)>");
    });

  }

  {

    const testFileContent = ts`
      class Foo {
        public value: string = "";
      }
      export const instance = new Foo();
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should link inferred types to the section of their declaration", () => {
      expect(extractTypeOfRenderedContent("instance", content).inlineType).toContain("[Foo](#foo)");
      expect(extractSection("Foo", content)).toContain("internal");
    });

  }

  {

    const depth = 20;

    const interfaces = Array.from({ length: depth }, (_, index) => ts`
      interface Level${index} { first: Level${index + 1}; second: Level${index + 1}; }
    `).join("\n");

    const testFileContent = ts`
      ${interfaces}
      interface Level${depth} { value: string; }
      export type Root = Level0;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should link types that are referenced more than once instead of expanding them", () => {
      expect(extractTypeOfRenderedContent("Root", content).inlineType).toContain("[Level0](#level0)");
      expect(content.match(/^### Level\d+$/gm)).toHaveLength(depth + 1);
      expect(content.length).toBeLessThan(100_000);
    });

  }

  {

    const depth = 15;

    const nestedObject = Array.from({ length: depth }).reduce<string>(
      nested => `{ nested: ${nested} }`,
      "{ value: \"value\" }"
    );

    const testFileContent = ts`
      export const deep = ${nestedObject};
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should stop expanding nested inferred types after 10 levels", () => {
      const { multilineType } = extractTypeOfRenderedContent("deep", content);
      expect(multilineType?.match(/nested/g)).toHaveLength(10);
      expect(multilineType).not.toContain("value");
    });

  }

  {

    const testFileContent = ts`
      interface Options {
        language?: "DE" | "EN";
      }
      export type Language = Exclude<Options["language"], undefined>;
      export type Defined = NonNullable<string | undefined>;
      export type Loose = Partial<Options>;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render the result of library types that fit inline", () => {
      expect(extractTypeOfRenderedContent("Language", content).inlineType).toBe("\"DE\" | \"EN\"  ");
      expect(extractTypeOfRenderedContent("Defined", content).inlineType).toBe("string  ");
    });

    it("should keep the name of library types whose result needs an expansion", () => {
      const { inlineType, multilineType } = extractTypeOfRenderedContent("Loose", content);
      expect(inlineType).toContain("Partial<[Options](#options)>");
      expect(multilineType).toContain("language");
    });

  }

  {

    const testFileContent = ts`
      const Color = { Blue: "blue", Red: "red" } as const;
      type Color = typeof Color[keyof typeof Color];

      const Box = { create(): Box { return { size: 1 }; } };
      interface Box { parent?: Box; size: number; }

      export type ColorReference = Color;
      export type BoxReference = Box;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render the type of a reference whose target has no section", () => {
      expect(extractTypeOfRenderedContent("ColorReference", content).inlineType).toBe("\"blue\" | \"red\"  ");
    });

    it("should expand the type of a reference whose target has no section", () => {
      const { inlineType, multilineType } = extractTypeOfRenderedContent("BoxReference", content);
      expect(inlineType).toBe("Box  ");
      expect(multilineType).toContain("size number");
    });

    it("should not expand a recursive type of a reference whose target has no section again", () => {
      const { multilineType } = extractTypeOfRenderedContent("BoxReference", content);
      expect(multilineType?.match(/parent/g)).toHaveLength(1);
    });

  }

  {

    const testFileContent = ts`
      export const Box = { size: 1 };
      export interface Box { size: number; }
      export type BoxReference = Box;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should link to the section of an exported target that is not a type", () => {
      const { inlineType, multilineType } = extractTypeOfRenderedContent("BoxReference", content);
      expect(inlineType).toContain("[Box](#box)");
      expect(multilineType).toBeUndefined();
    });

  }

  {

    const testFileContent = ts`
      import { Missing } from "missing";
      export type MissingReference = Missing;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render the written name of an unresolved import", () => {
      expect(extractTypeOfRenderedContent("MissingReference", content).inlineType).toBe("Missing  ");
    });

  }

  {

    const depth = 9;

    const levels = Array.from({ length: depth }, (_, index) => ts`
      const level${index + 1} = { a: level${index}, b: level${index}, c: level${index}, d: level${index} };
    `).join("\n");

    const testFileContent = ts`
      const level0 = { value: "value" };
      ${levels}
      export const root = level${depth};
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should limit how often shared inferred types are expanded", () => {
      expect(content).toContain("value string");
      expect(content.length).toBeLessThan(100_000);
    });

  }

  {

    const propertyCount = 300;

    const properties = Array.from({ length: propertyCount }, (_, index) => `p${index}: { value${index}: ${index} }`).join(", ");

    const testFileContent = ts`
      export const root = { ${properties} };
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should expand every inferred type that is not shared", () => {
      expect(content.match(/value\d+ number/g)).toHaveLength(propertyCount);
    });

  }

  {

    const propertyCount = 150;

    const properties = Array.from({ length: propertyCount }, (_, index) => `p${index}: shared`).join(", ");

    const testFileContent = ts`
      const shared = { value: 1 };
      export const root = { ${properties} };
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should expand an inferred type for every property of a flat object that shares it", () => {
      expect(content.match(/value number/g)).toHaveLength(propertyCount);
    });

  }

  {

    const testFileContent = ts`
      export enum Kind { Circle, Square }
      enum Local { A = "a", B = "b" }

      export interface Circle { kind: Kind.Circle; }
      export type Kinds = Kind.Circle | Kind.Square;
      export type LocalReference = Local.A;
    `;

    const [content] = renderMarkdown(testFileContent);

    it("should render the name of a referenced enum member instead of its value", () => {
      expect(content).toContain("kind Kind.Circle");
      expect(extractTypeOfRenderedContent("Kinds", content).inlineType).toBe("Kind.Circle | Kind.Square  ");
      expect(extractTypeOfRenderedContent("LocalReference", content).inlineType).toBe("Local.A  ");
    });

  }

  {

    const testFileContent = ts`
      interface Foo { prop: string; }
      export type Primitive = Array<string>;
      export type Documented = Array<Foo>;
      export type Nested = Promise<Array<string>>;
      export type Optional = Array<string> | undefined;
      export type Expanded = Array<{ prop: string; }>;
      export type Syntax = string[];
    `;

    const { model } = compile(testFileContent);
    const ctx = createRenderContext(BuiltInRenderers.Markdown, model);
    ctx.config.externalTypes = { [TypeKind.Array]: "https://example.com/array" };
    const [content] = Object.values(ctx.renderer.render(ctx, model));

    it("should link arrays that are written as a reference to their external documentation", () => {
      expect(extractTypeOfRenderedContent("Primitive", content).inlineType).toBe("[Array](https://example.com/array)<string>  ");
      expect(extractTypeOfRenderedContent("Documented", content).inlineType).toBe("[Array](https://example.com/array)<[Foo](#foo)>  ");
      expect(extractTypeOfRenderedContent("Nested", content).inlineType).toBe("Promise<[Array](https://example.com/array)<string>>  ");
      expect(extractTypeOfRenderedContent("Optional", content).inlineType).toBe("[Array](https://example.com/array)<string> | undefined  ");
    });

    it("should not repeat an element type that the reference already shows", () => {
      expect(extractTypeOfRenderedContent("Primitive", content).multilineType).toBeUndefined();
      expect(extractTypeOfRenderedContent("Documented", content).multilineType).toBeUndefined();
      expect(extractTypeOfRenderedContent("Optional", content).multilineType).toBeUndefined();
    });

    it("should expand an element type that does not fit inline", () => {
      const { inlineType, multilineType } = extractTypeOfRenderedContent("Expanded", content);
      expect(inlineType).toBe("[Array](https://example.com/array)<type literal>  ");
      expect(multilineType).toContain("prop string");
    });

    it("should keep listing the element type of arrays that are not written as a reference", () => {
      const { inlineType, multilineType } = extractTypeOfRenderedContent("Syntax", content);
      expect(inlineType).toBe("[Array](https://example.com/array)  ");
      expect(multilineType).toContain("- string");
    });

  }

});
