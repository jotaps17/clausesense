/**
 * Gera a extensão Calculadora Jurídica em dist/calculadora/.
 *
 *   node scripts/calculadora/build.mjs [--dev]
 *
 * É uma extensão separada da ClauseSense (a Chrome Web Store exige finalidade única), com
 * manifest, permissões e ficha próprios. A versão vem de calculadora/package.json.
 */
import * as esbuild from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const APP = join(ROOT, "calculadora");
const SRC = join(APP, "src");
const OUT = join(ROOT, "dist/calculadora");
const dev = process.argv.includes("--dev");

rmSync(OUT, { recursive: true, force: true });
for (const dir of ["popup", "options", "icons"]) mkdirSync(join(OUT, dir), { recursive: true });

const config = {
  bundle: true,
  minify: !dev,
  sourcemap: dev ? "inline" : false,
  legalComments: "none",
  charset: "utf8",
  target: "chrome116",
  format: "esm",
  jsx: "automatic",
  jsxImportSource: "preact",
  define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' },
};

await Promise.all([
  esbuild.build({ ...config, entryPoints: [join(SRC, "popup/App.tsx")], outfile: join(OUT, "popup/App.js") }),
  esbuild.build({ ...config, entryPoints: [join(SRC, "options/options.ts")], outfile: join(OUT, "options/options.js") }),
]);

for (const f of ["popup/index.html", "popup/styles.css", "options/index.html", "options/options.css"]) {
  cpSync(join(SRC, f), join(OUT, f));
}
for (const size of [16, 32, 48, 128]) cpSync(join(SRC, `icons/${size}.png`), join(OUT, `icons/${size}.png`));
cpSync(join(SRC, "_locales"), join(OUT, "_locales"), { recursive: true });

const pkg = JSON.parse(readFileSync(join(APP, "package.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(APP, "manifest.chrome.json"), "utf8"));
manifest.version = pkg.version;
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, dev ? 2 : 0));

console.log(`Build complete → dist/calculadora/ (${dev ? "dev" : "production"}, v${pkg.version})`);
