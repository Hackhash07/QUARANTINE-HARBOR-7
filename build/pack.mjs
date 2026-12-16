import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
await build({
  entryPoints: ["dist/game.js"],
  inject: ["build/engine.js"],
  define: { __COMPAT__: "true" },
  bundle: true,
  external: ["./rapier.mjs", "./recast.es6.js"],
  minify: true,
  format: "iife",
  target: "es2020",
  outfile: "dist/compat.js",
  legalComments: "inline",
});
const html = await readFile("dist/index.html", "utf8");
await writeFile(
  "dist/compat.html",
  html
    .replace('<html lang="en">', '<html lang="en" data-compat>')
    .replace(
      /<script defer src="babylon.js"[\s\S]*?<\/body>/,
      '<script defer src="compat.js"></script></body>',
    ),
);
