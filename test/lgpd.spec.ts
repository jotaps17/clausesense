import { runEngine } from "../src/engine/index";
import { readFileSync } from "fs";
import { join } from "path";

const meta = (url = "https://exemplo.com.br/privacidade") => ({ url, title: "Política", language: "pt" });
const ids = (text: string, url?: string) =>
  runEngine(text, meta(url), "pt-BR").findings.map((f) => f.rule_id);
const fixture = (name: string) => readFileSync(join(__dirname, "fixtures", name), "utf-8");

describe("Portuguese patterns on common rules", () => {
  const found = ids(fixture("politica_ptbr_sample.txt"));

  it.each([
    "sharing.third_parties_unspecified",
    "sharing.data_sale",
    "sharing.ad_tech",
    "collection.precise_geolocation",
    "collection.biometrics",
    "collection.device_fingerprinting",
    "retention.indefinite",
    "retention.post_deletion",
    "change.unilateral_amendment",
    "dispute.forced_arbitration",
    "dispute.unilateral_forum",
    "consent.bundled_acceptance",
  ])("fires %s on a Portuguese policy", (id) => {
    expect(found).toContain(id);
  });

  it("does NOT fire data_sale when the policy says it does not sell", () => {
    expect(ids("Não vendemos seus dados pessoais a ninguém.")).not.toContain("sharing.data_sale");
  });

  it("does NOT fire unilateral_amendment when notice is promised", () => {
    expect(
      ids("Podemos alterar estes termos a qualquer momento, e iremos notificar você por e-mail com antecedência de 30 dias.")
    ).not.toContain("change.unilateral_amendment");
  });

  it("titles are returned in Portuguese for pt-BR locale", () => {
    const r = runEngine("Podemos vender seus dados.", meta(), "pt-BR");
    expect(r.findings.find((f) => f.rule_id === "sharing.data_sale")?.title).toBe("Dados pessoais podem ser vendidos");
  });
});

describe("LGPD rules", () => {
  it("flags missing LGPD items on a non-compliant policy", () => {
    const found = ids(fixture("politica_ptbr_sample.txt"));
    for (const id of [
      "br.lgpd.no_titular_rights",
      "br.lgpd.no_encarregado",
      "br.lgpd.no_legal_basis",
      "br.lgpd.consent_generic",
      "br.lgpd.sensitive_data",
      "br.lgpd.international_transfer",
      "br.lgpd.no_anpd_reference",
    ]) {
      expect(found).toContain(id);
    }
  });

  it("raises no LGPD finding on a compliant policy", () => {
    const found = ids(fixture("politica_ptbr_conforme.txt"));
    expect(found.filter((id) => id.startsWith("br.lgpd."))).toEqual([]);
  });

  it("no_titular_rights is negated by a rights section anywhere in the document", () => {
    const filler = " Texto institucional sem relação com o tema.".repeat(30);
    const text =
      "Esta política segue a LGPD." + filler +
      " Direitos do titular: acesso, correção, eliminação e portabilidade.";
    expect(ids(text)).not.toContain("br.lgpd.no_titular_rights");
  });

  it("children rule fires without parental consent and is negated with it", () => {
    expect(ids("Coletamos dados pessoais de crianças que usam o aplicativo.")).toContain(
      "br.lgpd.children_no_parental_consent"
    );
    expect(
      ids("Coletamos dados pessoais de crianças somente com o consentimento de um dos pais ou responsável legal.")
    ).not.toContain("br.lgpd.children_no_parental_consent");
  });

  it("BR rules run for a Portuguese policy on a .com domain without naming the LGPD", () => {
    const r = runEngine(
      "Política de Privacidade. Coletamos dados pessoais de crianças.",
      meta("https://example.com/privacy"),
      "pt-BR"
    );
    expect(r.detected_jurisdictions.BR).toBeGreaterThanOrEqual(0.25);
    expect(r.findings.map((f) => f.rule_id)).toContain("br.lgpd.children_no_parental_consent");
  });
});
