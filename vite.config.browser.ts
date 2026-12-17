import { config, defineConfig } from "@schoero/configs/vite";
import noBundlePlugin from "vite-plugin-no-bundle";

import { declarations } from "./vite.config.declarations";

import type { RuntimeConfig } from "vitest";


export default defineConfig(<RuntimeConfig>{
  ...config,
  build: {
    emptyOutDir: true,
    lib: {
      entry: ["/src/api/browser.entry.ts"],
      formats: ["es"]
    },
    minify: false,
    outDir: "lib/browser",
    rollupOptions: {
      external: [
        "minimatch",
        "typescript",
        /node_modules/,
        /^node:.*/
      ]
    },
    target: "es6"
  },
  plugins: [
    ...config.plugins ?? [],
    noBundlePlugin(),
    declarations()
  ]
});
