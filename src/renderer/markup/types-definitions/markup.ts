import type { Model } from "unwritten:interpreter:type-definitions/model";
import type { SymbolId, TypeId } from "unwritten:interpreter:type-definitions/shared";
import type { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import type { LinkRegistry, SourceFile } from "unwritten:renderer/markup/registry/registry";
import type { RenderBrowserContext, RenderNodeContext } from "unwritten:type-definitions/context";
import type { Renderer } from "unwritten:type-definitions/renderer";


// Markup
interface BaseMarkupRenderer extends Renderer {
  fileExtension: ".html" | ".md";
  name: BuiltInRenderers.HTML | BuiltInRenderers.Markdown;
  initializeContext(ctx: MarkupRenderContext, model: Model): void;
}

interface BaseMarkupRenderContext {
  currentFile: SourceFile;
  /** Types that are being expanded inline, outermost first. */
  expandingTypeIds: readonly TypeId[];
  /** Entities that the exports of the entry files document. */
  exportedIds: ReadonlySet<SymbolId>;
  /** Types of the project that the current file documents because it references them without exporting them. */
  internalIds: Set<SymbolId>;
  links: LinkRegistry;
  memberContext: readonly string[];
  model: Model;
  /** Namespaces whose exports are being documented, outermost first. */
  namespaceIds: readonly SymbolId[];
  get indentation(): number;
  set indentation(value: number);
  get nesting(): number;
  set nesting(value: number);
  _indentation?: number;
  _nesting?: number;
}

export interface MarkupRenderNodeContext<CustomMarkupRenderer extends BaseMarkupRenderer> extends
  BaseMarkupRenderContext,
  RenderNodeContext<CustomMarkupRenderer> {}

export interface MarkupRenderBrowserContext<CustomMarkupRenderer extends BaseMarkupRenderer> extends
  BaseMarkupRenderContext,
  RenderBrowserContext<CustomMarkupRenderer> {}

export type MarkupRenderer = HTMLRenderer | MarkdownRenderer;
export type MarkupRenderContext = HTMLRenderContext | MarkdownRenderContext;


// HTML
export interface HTMLRenderer extends BaseMarkupRenderer {
  fileExtension: ".html";
  name: BuiltInRenderers.HTML;
}

export interface HTMLRenderNodeContext extends MarkupRenderNodeContext<HTMLRenderer> {}
export interface HTMLRenderBrowserContext extends MarkupRenderBrowserContext<HTMLRenderer> {}
export type HTMLRenderContext = HTMLRenderBrowserContext | HTMLRenderNodeContext;


// Markdown
export interface MarkdownRenderer extends BaseMarkupRenderer {
  fileExtension: ".md";
  name: BuiltInRenderers.Markdown;
}

export interface MarkdownRenderNodeContext extends MarkupRenderNodeContext<MarkdownRenderer> {}
export interface MarkdownBrowserRenderContext extends MarkupRenderBrowserContext<MarkdownRenderer> {}
export type MarkdownRenderContext = MarkdownBrowserRenderContext | MarkdownRenderNodeContext;
