import { config, defineConfig } from "@schoero/configs/vite";
import shebang from "rollup-plugin-preserve-shebang";
import noBundlePlugin from "vite-plugin-no-bundle";

import { declarations } from "./vite.config.declarations";

import type { RuntimeConfig } from "vitest";


export default defineConfig(<RuntimeConfig>{
  ...config,
  build: {
    emptyOutDir: true,
    lib: {
      entry: ["src/bin/index.ts", "src/api/node.entry.ts"],
      formats: ["es"]
    },
    minify: false,
    outDir: "lib/node",
    rollupOptions: {
      external: [
        /node_modules/,
        /^node:.*/
      ]
    },
    target: "ES2020"
  },
  plugins: [
    ...config.plugins ?? [],
    noBundlePlugin(),
    shebang(),
    declarations()
  ],
  test: {
    ...config.test,
    testTimeout: 30_000
  }
});
