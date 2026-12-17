/** Entradas que vêm de fora (rede, armazenamento, usuário) e regras do manifest da calculadora. */
import { readFileSync } from "fs";
import { join } from "path";
import { COMPETENCIA_RE, INDICES, TAXA_RE, bcbUrl, parseRespostaBcb, sanitizeSerie } from "../../calculadora/src/engine/bcb";
import { lerPercentual, lerValor } from "../../calculadora/src/shared/entrada";
import { RASCUNHO_VAZIO, sanitizeRascunho } from "../../calculadora/src/shared/rascunho";

const ROOT = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("resposta do Banco Central", () => {
  it("converte o formato do SGS", () => {
    expect(parseRespostaBcb([{ data: "01/01/2024", valor: "0.42" }, { data: "01/02/2024", valor: "-0.07" }]))
      .toEqual({ "2024-01": "0.42", "2024-02": "-0.07" });
  });

  it.each([
    ["objeto em vez de lista", { erro: "x" }],
    ["valor numérico", [{ data: "01/01/2024", valor: 0.42 }]],
    ["valor com script", [{ data: "01/01/2024", valor: "<script>" }]],
    ["valor absurdo", [{ data: "01/01/2024", valor: "12345.6" }]],
    ["data em outro formato", [{ data: "2024-01-01", valor: "0.42" }]],
    ["item nulo", [null]],
    ["lista enorme", Array.from({ length: 501 }, () => ({ data: "01/01/2024", valor: "0.1" }))],
  ])("recusa %s", (_nome, json) => {
    expect(() => parseRespostaBcb(json)).toThrow();
  });

  it("guarda só pares válidos lidos do armazenamento", () => {
    const sujo = JSON.parse('{"2024-01":"0.42","2024-13":"0.1","__proto__":"x","2024-02":1,"1980-01":"0.1"}');
    const limpo = sanitizeSerie(sujo);
    expect(limpo).toEqual({ "2024-01": "0.42" });
    expect(Object.getPrototypeOf(limpo)).toBe(Object.prototype);
    expect(sanitizeSerie(["0.1"])).toEqual({});
    expect(sanitizeSerie(null)).toEqual({});
  });

  it("só monta URLs do domínio do BCB", () => {
    const url = new URL(bcbUrl("IPCA-E", "01/01/2024", "31/12/2024"));
    expect(url.origin).toBe("https://api.bcb.gov.br");
    expect(url.pathname).toBe("/dados/serie/bcdata.sgs.10764/dados");
  });
});

describe("índices embutidos", () => {
  const embutidos = JSON.parse(read("calculadora/data/indices.json"));

  it("têm formato válido e nenhum valor fora do padrão", () => {
    expect(typeof embutidos.geradoEm).toBe("string");
    for (const [indice, serie] of Object.entries<Record<string, string>>(embutidos.series)) {
      expect(INDICES).toContain(indice);
      for (const [k, v] of Object.entries(serie)) {
        expect(k).toMatch(COMPETENCIA_RE);
        expect(v).toMatch(TAXA_RE);
      }
    }
  });
});

describe("campos digitados", () => {
  it("lê valores em reais no formato brasileiro", () => {
    expect(lerValor("1.234,56").toString()).toBe("1234.56");
    expect(lerValor("R$ 10.000").toString()).toBe("10000");
    expect(lerValor("1234,5").toString()).toBe("1234.5");
    expect(lerValor("1234.56").toString()).toBe("1234.56");
    expect(lerValor("1.234.567,89").toString()).toBe("1234567.89");
  });

  it("lê percentuais com ponto ou vírgula decimal", () => {
    expect(lerPercentual("0,5").toString()).toBe("0.5");
    expect(lerPercentual("0.125").toString()).toBe("0.125");
    expect(lerPercentual("10%").toString()).toBe("10");
  });

  it("recusa lixo com mensagem clara", () => {
    for (const t of ["abc", "1,2,3", "=1+1", "1".repeat(30)]) expect(() => lerValor(t)).toThrow(/Número/);
  });
});

describe("rascunho do formulário", () => {
  it("descarta campos desconhecidos, tipos errados e textos longos", () => {
    const r = sanitizeRascunho({ valor: "x".repeat(100), indice: "BITCOIN", aba: "outra", multaAtiva: "sim", extra: 1, honBase: "causa" });
    expect(r.valor).toHaveLength(40);
    expect(r.indice).toBe(RASCUNHO_VAZIO.indice);
    expect(r.aba).toBe("judicial");
    expect(r.multaAtiva).toBe(false);
    expect(r.honBase).toBe("causa");
    expect(r).not.toHaveProperty("extra");
    expect(sanitizeRascunho("lixo")).toEqual(RASCUNHO_VAZIO);
  });
});

describe("manifest da calculadora", () => {
  const m = JSON.parse(read("calculadora/manifest.chrome.json"));

  it("pede só storage e, opcionalmente, o domínio do BCB", () => {
    expect(m.permissions).toEqual(["storage"]);
    expect(m.optional_host_permissions).toEqual(["https://api.bcb.gov.br/*"]);
    for (const key of ["host_permissions", "optional_permissions", "content_scripts", "background", "externally_connectable", "web_accessible_resources", "update_url"]) {
      expect(m).not.toHaveProperty(key);
    }
    const doc = read("calculadora/docs/chrome-web-store.md");
    for (const p of [...m.permissions, "api.bcb.gov.br"]) expect(doc).toContain(p);
  });

  it("CSP só executa código do pacote e só conecta ao BCB", () => {
    const policy: string = m.content_security_policy.extension_pages;
    const dir = new Map(policy.split(";").map((part) => {
      const [name, ...src] = part.trim().split(/\s+/);
      return [name, src] as const;
    }));
    expect(dir.get("script-src")).toEqual(["'self'"]);
    expect(dir.get("object-src")).toEqual(["'none'"]);
    expect(dir.get("base-uri")).toEqual(["'none'"]);
    expect(dir.get("form-action")).toEqual(["'none'"]);
    expect(dir.get("connect-src")).toEqual(["https://api.bcb.gov.br"]);
    expect(policy).not.toMatch(/unsafe-|\*/);
  });

  it("nome e descrição vêm de _locales, dentro do limite da loja", () => {
    expect(m.name).toBe("__MSG_extName__");
    expect(m.version).toBe("0.0.0");
    for (const locale of ["pt_BR", "en"]) {
      const msgs = JSON.parse(read(`calculadora/src/_locales/${locale}/messages.json`));
      for (const [, key] of JSON.stringify(m).matchAll(/__MSG_([A-Za-z0-9_@]+)__/g)) expect(msgs).toHaveProperty(key as string);
      expect(msgs.extDescription.message.length).toBeLessThanOrEqual(132);
      expect(msgs.extName.message.length).toBeLessThanOrEqual(75);
    }
  });

  it("o pacote passa na verificação (rede só para o BCB)", () => {
    const { execFileSync } = require("child_process");
    execFileSync(process.execPath, [join(ROOT, "scripts/calculadora/build.mjs")], { cwd: ROOT, stdio: "ignore" });
    const out = execFileSync(process.execPath, [
      "--input-type=module", "-e",
      `import { verify } from "./scripts/verify.mjs";
       const pkg = JSON.parse((await import("fs")).readFileSync("calculadora/package.json", "utf8"));
       console.log(JSON.stringify({
         ok: verify("dist/calculadora", pkg.version, { networkOrigins: ["https://api.bcb.gov.br"] }),
         semRede: verify("dist/calculadora", pkg.version),
       }));`,
    ], { cwd: ROOT, encoding: "utf8" });
    const { ok, semRede } = JSON.parse(out);
    expect(ok).toEqual([]);
    // Sem a liberação explícita, a mesma verificação barra o acesso à rede.
    expect(semRede.join("\n")).toMatch(/connect-src|unexpected URL/);
  }, 60_000);
});

describe("séries do BCB", () => {
  it("usa as séries mensais (IPCA-15 e TR do ContaLegal apontavam para anual e diária)", () => {
    const { SERIES_BCB } = require("../../calculadora/src/engine/bcb");
    expect(SERIES_BCB["IPCA-15"]).toBe(7478);
    expect(SERIES_BCB.TR).toBe(7811);
  });

  it("descarta o mês corrente, ainda parcial", () => {
    const { soMesesEncerrados } = require("../../calculadora/src/engine/bcb");
    expect(soMesesEncerrados({ "2026-11": "0.97", "2026-12": "0.66", "2027-01": "1" }, new Date(2026, 11, 17)))
      .toEqual({ "2026-11": "0.97" });
  });
});
