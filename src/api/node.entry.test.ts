import ts from "typescript";
import { expect, it } from "vitest";

import * as browserAPI from "unwritten:api/browser.entry";
import * as nodeAPI from "unwritten:api/node.entry";
import { compile as compileFiles } from "unwritten:compiler:node";
import { getDefaultConfig } from "unwritten:config/config";
import { createContext as createInterpreterContext } from "unwritten:interpreter:utils/context";
import { getEntryFileSymbolsFromProgram } from "unwritten:interpreter:utils/ts";
import { interpret } from "unwritten:interpreter/ast/symbol";
import fs from "unwritten:platform/file-system/node";
import os from "unwritten:platform/os/node";
import path from "unwritten:platform/path/node";
import process from "unwritten:platform/process/node";
import { BuiltInRenderers } from "unwritten:renderer/enums/renderer";
import { compile } from "unwritten:tests:utils/compile";
import { createRenderContext } from "unwritten:tests:utils/context";
import { scope } from "unwritten:tests:utils/scope";
import { createContext as createDefaultContext } from "unwritten:utils/context";
import { ts as code } from "unwritten:utils/template";


scope("Integration", "API", () => {

  it.each([
    ["node", nodeAPI],
    ["browser", browserAPI]
  ])("should export what a custom renderer needs to read the model from the %s entry", (_, api) => {

    const { EntityKind, getEntities, getEntity, resolveType, TypeKind } = api;

    const { model } = compile(code`
      export interface Interface {
        prop: string;
      }
    `);

    const [sourceFile] = getEntities(model, model.entryFiles, EntityKind.SourceFile);
    const exportedInterface = getEntity(model, sourceFile.exports[0].symbolId, EntityKind.Interface);
    const [property] = getEntities(model, exportedInterface.properties, EntityKind.Property);

    expect(property.name).toBe("prop");
    expect(resolveType(model, property.type).kind).toBe(TypeKind.String);

  });

  it("should document the source of unwritten", () => {

    const defaultContext = createDefaultContext({ fs, logger: undefined, os, path, process, ts });

    const { program } = compileFiles(defaultContext, ["src/api/node.entry.ts", "src/type-definitions/context.ts"], "tsconfig.json");
    const interpreterContext = createInterpreterContext(defaultContext, program, getDefaultConfig());
    const model = interpret(interpreterContext, getEntryFileSymbolsFromProgram(interpreterContext, program));

    for(const ctx of [createRenderContext(BuiltInRenderers.Markdown, model), createRenderContext(BuiltInRenderers.HTML, model)]){
      const [api, context] = Object.values(ctx.renderer.render(ctx, model));
      expect(api).toContain("getEntities");
      expect(context).toContain("RenderContext");
    }

  }, 60_000);

});
