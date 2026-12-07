import type { RulePattern } from "../../../shared/types";

/**
 * Portuguese (pt-BR) patterns for the common rules.
 *
 * The common rules were written with English patterns only, so a policy in
 * Portuguese produced almost no findings. These patterns are merged into the
 * matching rule by id (see mergeLocalePatterns in engine/index.ts).
 * Text is lowercased by normalizeText before matching.
 */
export interface LocaleExtension {
  patterns?: RulePattern[];
  negated_by?: RegExp[];
}

// Common building blocks
const DADOS = "(dados|informações|informacoes)";
const SEUS = "(seus\\s+|suas\\s+|os\\s+seus\\s+|as\\s+suas\\s+)?";
const PESSOAIS = "(\\s+pessoais)?";

const re = (src: string) => new RegExp(src, "i");

export const ptPatterns: Record<string, LocaleExtension> = {
  // ── Data sharing ───────────────────────────────────────────────────────────
  "sharing.third_parties_unspecified": {
    patterns: [
      { type: "regex", value: re(`compartilh(ar|amos|ados?|amento)\\s+(de\\s+)?${SEUS}${DADOS}${PESSOAIS}\\s+(com|a)\\s+(terceiros|parceiros)`) },
      { type: "regex", value: re(`(podemos|poderemos|poderá|poderão)\\s+compartilhar.{0,60}(terceiros|parceiros)`) },
      { type: "phrase", value: "empresas parceiras e afiliadas" },
      { type: "phrase", value: "parceiros comerciais" },
    ],
    negated_by: [
      re(`não\\s+(vendemos|compartilhamos)\\s+${SEUS}${DADOS}`),
      re(`nunca\\s+(vendemos|compartilhamos)`),
    ],
  },
  "sharing.data_sale": {
    patterns: [
      { type: "regex", value: re(`vend(er|emos|a|idos?|idas?)\\s+${SEUS}${DADOS}`) },
      { type: "regex", value: re(`venda\\s+(de\\s+)?${SEUS}${DADOS}`) },
      { type: "regex", value: re(`monetiza(r|ção|cao)\\s+(de\\s+)?${SEUS}${DADOS}`) },
    ],
    negated_by: [
      re(`não\\s+vendemos`),
      re(`nunca\\s+(venderemos|vendemos)`),
      re(`não\\s+(realizamos|fazemos)\\s+(a\\s+)?venda`),
    ],
  },
  "sharing.ad_tech": {
    patterns: [
      { type: "phrase", value: "publicidade direcionada" },
      { type: "phrase", value: "publicidade personalizada" },
      { type: "phrase", value: "publicidade comportamental" },
      { type: "phrase", value: "anúncios personalizados" },
      { type: "regex", value: re(`(parceiros|redes|empresas)\\s+de\\s+(publicidade|anúncios|marketing)`) },
    ],
  },

  // ── Data collection ────────────────────────────────────────────────────────
  "collection.precise_geolocation": {
    patterns: [
      { type: "phrase", value: "localização precisa" },
      { type: "phrase", value: "geolocalização precisa" },
      { type: "phrase", value: "localização em tempo real" },
      { type: "regex", value: re(`colet(ar|amos|ados?)\\s+(a\\s+)?${SEUS}(dados\\s+de\\s+)?(localização|gps|geolocalização)`) },
      { type: "regex", value: re(`(dados|informações)\\s+de\\s+(localização|geolocalização|gps)`) },
    ],
  },
  "collection.biometrics": {
    patterns: [
      { type: "regex", value: re(`(dados|informações|identificadores)\\s+biométric[oa]s`) },
      { type: "phrase", value: "reconhecimento facial" },
      { type: "phrase", value: "impressão digital" },
      { type: "phrase", value: "impressões digitais" },
      { type: "phrase", value: "biometria" },
    ],
  },
  "collection.device_fingerprinting": {
    patterns: [
      { type: "phrase", value: "identificador do dispositivo" },
      { type: "phrase", value: "identificadores do dispositivo" },
      { type: "phrase", value: "impressão digital do navegador" },
      { type: "phrase", value: "fingerprinting" },
      { type: "regex", value: re(`identificar\\s+(de\\s+forma\\s+única|unicamente)\\s+${SEUS}dispositivo`) },
    ],
  },
  "collection.inferred_data": {
    patterns: [
      { type: "regex", value: re(`infer(ir|imos|ências)\\s+(sobre|a\\s+respeito\\s+de)\\s+(você|seus|suas)`) },
      { type: "phrase", value: "dados inferidos" },
      { type: "phrase", value: "dados derivados" },
      { type: "phrase", value: "perfil de interesses" },
    ],
  },

  // ── Data retention ─────────────────────────────────────────────────────────
  "retention.indefinite": {
    patterns: [
      { type: "phrase", value: "por tempo indeterminado" },
      { type: "phrase", value: "por prazo indeterminado" },
      { type: "phrase", value: "indefinidamente" },
      { type: "regex", value: re(`(armazena|mant[eé]|reter|guardar|conserva)\\w*.{0,60}enquanto\\s+(for|forem|julgarmos)\\s+necess[aá]ri`) },
    ],
    negated_by: [
      re(`(armazen|mant|ret|guard|conserv)\\w*.{0,60}(por|pelo\\s+prazo\\s+de)\\s+(até\\s+)?\\d+\\s+(dias?|meses|mês|anos?)`),
    ],
  },
  "retention.post_deletion": {
    patterns: [
      { type: "regex", value: re(`mesmo\\s+após\\s+(a\\s+)?(exclusão|encerramento|cancelamento)`) },
      { type: "regex", value: re(`(manter|reter|armazenar|guardar)\\w*.{0,60}após\\s+(a\\s+)?(exclusão|encerramento|cancelamento)\\s+(da|de\\s+sua)\\s+conta`) },
    ],
  },
  "retention.law_required_no_cap": {
    patterns: [
      { type: "regex", value: re(`(pelo\\s+tempo|pelo\\s+prazo|enquanto\\s+for)\\s+(exigido|necessário|determinado)\\s+(pela|por)\\s+(lei|legislação)`) },
      { type: "phrase", value: "cumprimento de obrigação legal ou regulatória" },
      { type: "phrase", value: "conforme exigido pela legislação aplicável" },
    ],
  },

  // ── Consent model ──────────────────────────────────────────────────────────
  "consent.bundled_acceptance": {
    patterns: [
      { type: "regex", value: re(`ao\\s+(utilizar|usar|acessar|se\\s+cadastrar|aceitar).{0,80}(você\\s+)?(concorda|consente|aceita|autoriza)`) },
      { type: "phrase", value: "o consentimento é condição para" },
    ],
  },
  "consent.continued_use": {
    patterns: [
      { type: "regex", value: re(`(uso|utilização)\\s+contínu[oa].{0,80}(constitui|significa|implica|representa)\\s+(sua\\s+)?(aceitação|concordância|consentimento)`) },
      { type: "regex", value: re(`continuar\\s+(a\\s+)?(usar|utilizar).{0,60}(concorda|aceita|consente)`) },
    ],
  },
  "consent.pre_ticked": {
    patterns: [
      { type: "phrase", value: "pré-selecionad" },
      { type: "phrase", value: "pré-marcad" },
      { type: "phrase", value: "marcado por padrão" },
      { type: "phrase", value: "ativado por padrão" },
    ],
  },

  // ── Dispute resolution ─────────────────────────────────────────────────────
  "dispute.forced_arbitration": {
    patterns: [
      { type: "phrase", value: "arbitragem obrigatória" },
      { type: "phrase", value: "arbitragem vinculante" },
      { type: "phrase", value: "cláusula compromissória" },
      { type: "regex", value: re(`(disputas?|controvérsias?|litígios?|conflitos?).{0,60}(será|serão|deverá|deverão)\\s+(ser\\s+)?(resolvid|dirimid|submetid)\\w*.{0,30}arbitra`) },
    ],
  },
  "dispute.class_action_waiver": {
    patterns: [
      { type: "regex", value: re(`renuncia\\w*.{0,60}(ação|ações)\\s+(coletiva|civil\\s+pública)`) },
      { type: "regex", value: re(`(ação|ações)\\s+coletivas?.{0,40}(renúncia|vedad|proibid)`) },
    ],
  },
  "dispute.unilateral_forum": {
    patterns: [
      { type: "regex", value: re(`fica\\s+eleito\\s+o\\s+foro`) },
      { type: "regex", value: re(`foro\\s+(exclusivo\\s+)?da\\s+comarca\\s+de`) },
      { type: "regex", value: re(`com\\s+renúncia\\s+(expressa\\s+)?a\\s+qualquer\\s+outro`) },
    ],
  },

  // ── Change of terms ────────────────────────────────────────────────────────
  "change.unilateral_amendment": {
    patterns: [
      { type: "regex", value: re(`(podemos|poderemos|reservamo-nos\\s+o\\s+direito\\s+de)\\s+(alterar|modificar|atualizar).{0,60}(a\\s+qualquer\\s+momento|sem\\s+(aviso|notificação)\\s*(prévi[oa])?)`) },
      { type: "regex", value: re(`(termos|política).{0,40}pode(m)?\\s+ser\\s+(alterad|modificad|atualizad)\\w*.{0,40}(a\\s+qualquer\\s+momento|sem\\s+(aviso|notificação))`) },
    ],
    negated_by: [
      re(`(iremos|vamos|será)\\s+(notificar|comunicar|avisar|informar)`),
      re(`com\\s+antecedência\\s+(mínima\\s+)?de\\s+\\d+`),
    ],
  },
  "change.continued_use_acceptance": {
    patterns: [
      { type: "regex", value: re(`(uso|utilização)\\s+contínu[oa].{0,80}(após|depois).{0,80}(aceitação|concordância)`) },
      { type: "regex", value: re(`ao\\s+continuar\\s+(a\\s+)?(usar|utilizar).{0,80}(alterações|atualizações|novos\\s+termos)`) },
    ],
  },

  // ── Security posture ───────────────────────────────────────────────────────
  "security.breach_no_notification": {
    patterns: [
      { type: "regex", value: re(`não\\s+(garantimos|podemos\\s+garantir)\\s+(a\\s+|total\\s+)?segurança`) },
      { type: "regex", value: re(`(não\\s+temos|sem)\\s+(obrigação|dever)\\s+de\\s+(notificar|informar|comunicar)`) },
    ],
    negated_by: [
      re(`(notificaremos|comunicaremos|informaremos).{0,80}(incidente|vazamento|violação)`),
    ],
  },
  "security.liability_disclaimer": {
    patterns: [
      { type: "regex", value: re(`não\\s+(nos\\s+)?responsabiliza\\w*.{0,80}(vazamento|incidente|acesso\\s+não\\s+autorizado|invasão)`) },
      { type: "regex", value: re(`isent\\w*\\s+de\\s+(qualquer\\s+)?responsabilidade.{0,80}(vazamento|incidente|acesso|segurança)`) },
    ],
  },
  "security.storage_location_undisclosed": {
    patterns: [
      { type: "regex", value: re(`(armazenad|processad|transferid)\\w*.{0,40}(em\\s+qualquer\\s+lugar|em\\s+qualquer\\s+país|ao\\s+redor\\s+do\\s+mundo|no\\s+exterior)`) },
      { type: "phrase", value: "servidores localizados em diversos países" },
    ],
  },

  // ── Dark patterns ──────────────────────────────────────────────────────────
  "dark.hard_opt_out": {
    patterns: [
      { type: "regex", value: re(`(cancelar|descadastr|revogar)\\w*.{0,60}(por\\s+carta|por\\s+escrito|via\\s+correio|presencialmente)`) },
      { type: "regex", value: re(`(cancelamento|revogação)\\s+pode\\s+levar\\s+(até\\s+)?\\d+\\s+dias`) },
    ],
  },
  "dark.confirmshaming": {
    patterns: [
      { type: "regex", value: re(`não,?\\s+(eu\\s+)?(não\\s+)?(quero|prefiro)\\s+(pagar\\s+mais|perder|continuar)`) },
    ],
  },
};
