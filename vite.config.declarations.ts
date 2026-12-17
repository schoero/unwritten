import dts from "vite-plugin-dts";


export const declarations = () => dts({
  beforeWriteFile: (filePath, content) => ({ content: addFileExtensions(content), filePath }),
  entryRoot: "./src",
  exclude: ["src/**/*.test.ts", "src/**/*.test-d.ts", "tests/**"],
  pathsToAliases: true,
  strictOutput: true
});


// Consumers that resolve modules like Node.js can't resolve relative imports without a file extension.
function addFileExtensions(content: string): string {
  return content.replace(
    /(\bfrom\s+|\bimport\s*\(?\s*)(["'])(\.{1,2}\/[^"']+)\2/g,
    (match, keyword: string, quote: string, path: string) => /\.(?:[cm]?js|json)$/.test(path)
      ? match
      : `${keyword}${quote}${path}.js${quote}`
  );
}
