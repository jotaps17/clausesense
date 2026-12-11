import { readFileSync } from "fs";
import { join } from "path";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const manifests = {
  chrome: JSON.parse(read("manifests/manifest.chrome.json")),
  firefox: JSON.parse(read("manifests/manifest.firefox.json")),
};

describe.each(Object.entries(manifests))("%s manifest", (_name, manifest) => {
  it("requests exactly the permissions documented for the store", () => {
    expect([...manifest.permissions].sort()).toEqual(["activeTab", "scripting", "storage"]);
    const doc = read("docs/chrome-web-store.md");
    for (const p of manifest.permissions) expect(doc).toContain("`" + p + "`");
  });

  it("asks for no site access and exposes nothing to web pages", () => {
    for (const key of [
      "host_permissions",
      "optional_host_permissions",
      "optional_permissions",
      "content_scripts",
      "externally_connectable",
      "web_accessible_resources",
      "update_url",
    ]) {
      expect(manifest).not.toHaveProperty(key);
    }
  });

  it("only runs packaged scripts and blocks every network request", () => {
    const policy: string = manifest.content_security_policy.extension_pages;
    const directives = new Map(
      policy.split(";").map((part) => {
        const [name, ...sources] = part.trim().split(/\s+/);
        return [name, sources] as const;
      })
    );
    expect(directives.get("script-src")).toEqual(["'self'"]);
    expect(directives.get("object-src")).toEqual(["'none'"]);
    expect(directives.get("base-uri")).toEqual(["'none'"]);
    expect(directives.get("form-action")).toEqual(["'none'"]);
    expect(directives.get("connect-src")).toEqual(["'none'"]);
    expect(policy).not.toMatch(/unsafe-(inline|eval)|\*|https?:/);
  });

  it("takes name and description from _locales, defined in every language", () => {
    expect(manifest.name).toBe("__MSG_extName__");
    expect(manifest.description).toBe("__MSG_extDescription__");
    for (const locale of ["en", "pt_BR", "es"]) {
      const messages = JSON.parse(read(`src/_locales/${locale}/messages.json`));
      for (const [, key] of JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_@]+)__/g)) {
        expect(messages).toHaveProperty(key as string);
      }
      // The store cuts descriptions longer than 132 characters.
      expect(messages.extDescription.message.length).toBeLessThanOrEqual(132);
    }
  });

  it("leaves the version to the build (stamped from package.json)", () => {
    expect(manifest.version).toBe("0.0.0");
  });
});

describe("built package", () => {
  it("passes the package check", () => {
    const { execFileSync } = require("child_process");
    execFileSync(process.execPath, [join(ROOT, "scripts/build.mjs"), "chrome"], { cwd: ROOT, stdio: "ignore" });
    const out = execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { verify } from "./scripts/verify.mjs";
         const pkg = JSON.parse((await import("fs")).readFileSync("package.json", "utf8"));
         console.log(JSON.stringify(verify("dist/chrome", pkg.version)));`,
      ],
      { cwd: ROOT, encoding: "utf8" }
    );
    expect(JSON.parse(out)).toEqual([]);
  }, 60_000);
});
