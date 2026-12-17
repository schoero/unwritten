import ts from "typescript";
import { build } from "vite";
import { beforeAll, expect, it } from "vitest";

import { mkdirSync, writeFileSync } from "unwritten:platform/file-system/node";
import { scope } from "unwritten:tests:utils/scope";


// The consumer has to be inside of the project to resolve the dependencies of the declarations.
const outDir = "node_modules/.unwritten-declarations";


scope("Integration", "Declarations", () => {

  beforeAll(() => {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(`${outDir}/package.json`, JSON.stringify({ type: "module" }));
  });

  it.each([
    ["node", "vite.config.ts"],
    ["browser", "vite.config.browser.ts"]
  ])("should emit declarations for the %s build that a consumer can resolve", async (platform, configFile) => {

    await build({
      build: { outDir: `${outDir}/${platform}` },
      configFile,
      logLevel: "silent"
    });

    const consumer = `${outDir}/${platform}.ts`;

    writeFileSync(consumer, `
      import { EntityKind, getEntities, TypeKind, resolveType } from "./${platform}/api/${platform}.entry.js";
      import type { Model, Renderer } from "./${platform}/api/${platform}.entry.js";

      export const renderer: Renderer = {
        fileExtension: ".txt",
        name: "custom",
        render: (ctx, model: Model) => {
          const [sourceFile] = getEntities(model, model.sourceFiles, EntityKind.SourceFile);
          const properties = getEntities(model, [], EntityKind.Property);
          const isString = properties.some(property => resolveType(model, property.type).kind === TypeKind.String);
          return { [sourceFile.path]: String(isString) };
        }
      };

      // @ts-expect-error - The model is not typed as any
      export const invalid: string = {} as Model;
    `);

    const program = ts.createProgram([consumer], {
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      noEmit: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      types: ["node"]
    });

    const diagnostics = ts.getPreEmitDiagnostics(program)
      .map(({ file, messageText }) => `${file?.fileName}: ${ts.flattenDiagnosticMessageText(messageText, "\n")}`);

    expect(diagnostics).toStrictEqual([]);

  }, 120_000);

});
