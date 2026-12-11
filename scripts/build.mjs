/**
 * Builds the extension into dist/<target>/.
 *
 *   node scripts/build.mjs [chrome|firefox] [--dev]
 *
 * Production (default): minified JavaScript, no source maps. --dev keeps the code
 * readable with inline source maps. The manifest version is stamped from package.json,
 * so the version lives in one place.
 */
import * as esbuild from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(ROOT, "src");

const args = process.argv.slice(2);
const dev = args.includes("--dev");
const targets = args.filter((a) => !a.startsWith("--"));
const target = targets[0] ?? "chrome";
if (!["chrome", "firefox"].includes(target)) {
  console.error(`Unknown target: ${target}. Use 'chrome' or 'firefox'.`);
  process.exit(1);
}

const OUT = join(ROOT, `dist/${target}`);
rmSync(OUT, { recursive: true, force: true });
for (const dir of ["background", "content", "popup", "options", "icons", "i18n"]) {
  mkdirSync(join(OUT, dir), { recursive: true });
}

const sharedConfig = {
  bundle: true,
  minify: !dev,
  sourcemap: dev ? "inline" : false,
  legalComments: "none",
  charset: "utf8",
  target: target === "chrome" ? "chrome116" : "firefox121",
  format: "esm",
  define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' },
};

await Promise.all([
  esbuild.build({ ...sharedConfig, entryPoints: [join(SRC, "background/index.ts")], outfile: join(OUT, "background/index.js") }),
  // Content scripts injected with scripting.executeScript run as classic scripts, not modules.
  esbuild.build({ ...sharedConfig, format: "iife", entryPoints: [join(SRC, "content/index.ts")], outfile: join(OUT, "content/index.js") }),
  esbuild.build({
    ...sharedConfig,
    entryPoints: [join(SRC, "popup/App.tsx")],
    outfile: join(OUT, "popup/App.js"),
    jsx: "automatic",
    jsxImportSource: "preact",
  }),
  esbuild.build({ ...sharedConfig, entryPoints: [join(SRC, "options/options.ts")], outfile: join(OUT, "options/options.js") }),
]);

// Static files
for (const f of ["popup/index.html", "popup/styles.css", "options/index.html"]) {
  cpSync(join(SRC, f), join(OUT, f));
}
for (const locale of ["en", "pt-BR", "es"]) {
  cpSync(join(SRC, `i18n/${locale}.json`), join(OUT, `i18n/${locale}.json`));
}
for (const size of [16, 32, 48, 128]) {
  cpSync(join(SRC, `icons/${size}.png`), join(OUT, `icons/${size}.png`));
}
// Strings Chrome itself reads (name, description, action title)
cpSync(join(SRC, "_locales"), join(OUT, "_locales"), { recursive: true });

// Manifest, with the version from package.json
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(ROOT, `manifests/manifest.${target}.json`), "utf8"));
manifest.version = pkg.version;
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, dev ? 2 : 0));

console.log(`Build complete → dist/${target}/ (${dev ? "dev" : "production"}, v${pkg.version})`);
