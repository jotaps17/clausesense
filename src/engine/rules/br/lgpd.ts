import type { Rule } from "../../../shared/types";

/**
 * Brazil — LGPD (Lei 13.709/2018).
 *
 * Several rules here flag the ABSENCE of something the LGPD requires. They are
 * triggered by any reference to the LGPD and use negation_scope "document", so
 * the negation is checked against the whole text, not just the nearby sentence.
 * Text is lowercased by normalizeText before matching.
 */

const LGPD_MENTION = /\blgpd\b|lei\s+(n[ºo°.]*\s*)?13\.709|lei\s+geral\s+de\s+prote[çc][ãa]o\s+de\s+dados/i;

export const rules: Rule[] = [
  {
    id: "br.lgpd.no_titular_rights",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "user_rights",
    severity: "high",
    title_i18n: {
      en: "Rights of data subjects under LGPD not addressed",
      pt: "Direitos do titular previstos na LGPD não descritos",
      es: "Derechos de los titulares de datos bajo la LGPD no contemplados",
    },
    explanation_i18n: {
      en: "LGPD art. 18 grants data subjects rights including access, correction, deletion, portability and consent withdrawal. This document cites the LGPD but does not describe these rights or how to exercise them.",
      pt: "O art. 18 da LGPD garante ao titular direitos como acesso, correção, eliminação, portabilidade e revogação do consentimento. O documento cita a LGPD, mas não descreve esses direitos nem como exercê-los.",
      es: "El art. 18 de la LGPD otorga a los titulares derechos como acceso, corrección, eliminación, portabilidad y revocación del consentimiento. El documento cita la LGPD pero no describe estos derechos ni cómo ejercerlos.",
    },
    patterns: [{ type: "regex", value: LGPD_MENTION }],
    negation_scope: "document",
    negated_by: [
      /direitos?\s+(do|dos|de)\s+titular.{0,400}(acesso|corre[çc][ãa]o|elimina[çc][ãa]o|exclus[ãa]o|portabilidade)/i,
      /(acesso|acessar).{0,150}(corre[çc][ãa]o|corrigir).{0,150}(elimina[çc][ãa]o|exclus[ãa]o|excluir|eliminar)/i,
      /art(igo|\.)?\s*18\s+da\s+(lgpd|lei)/i,
    ],
  },
  {
    id: "br.lgpd.no_encarregado",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "user_rights",
    severity: "medium",
    title_i18n: {
      en: "No DPO (Encarregado) contact under LGPD",
      pt: "Sem contato do Encarregado (DPO)",
      es: "Sin contacto del Encarregado (DPO) bajo la LGPD",
    },
    explanation_i18n: {
      en: "LGPD art. 41 requires controllers to appoint a Data Protection Officer (Encarregado) and publish their identity and contact details. This document does not provide them.",
      pt: "O art. 41 da LGPD exige que o controlador indique um Encarregado pelo tratamento de dados e divulgue sua identidade e contato. O documento não traz essas informações.",
      es: "El art. 41 de la LGPD exige designar un Encarregado (DPO) y publicar su identidad y contacto. El documento no los proporciona.",
    },
    patterns: [{ type: "regex", value: LGPD_MENTION }],
    negation_scope: "document",
    negated_by: [
      /encarregad[oa].{0,250}(contato|e-?mail|@|telefone|canal|formul[áa]rio)/i,
      /(contato|e-?mail|canal).{0,250}encarregad[oa]/i,
      /\bdpo\b.{0,200}(@|e-?mail|contato)/i,
    ],
  },
  {
    id: "br.lgpd.no_legal_basis",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "consent_model",
    severity: "medium",
    title_i18n: {
      en: "Legal basis for processing not stated (LGPD)",
      pt: "Base legal do tratamento não informada (LGPD)",
      es: "Base legal del tratamiento no informada (LGPD)",
    },
    explanation_i18n: {
      en: "LGPD arts. 7 and 9 require processing to rest on a legal basis (consent, contract, legal obligation, legitimate interest, etc.) and the data subject to be informed of it. The document does not say which basis applies.",
      pt: "Os arts. 7º e 9º da LGPD exigem que todo tratamento tenha uma base legal (consentimento, execução de contrato, obrigação legal, legítimo interesse etc.) e que o titular seja informado. O documento não indica qual base se aplica.",
      es: "Los arts. 7 y 9 de la LGPD exigen que el tratamiento tenga una base legal y que el titular sea informado. El documento no indica cuál se aplica.",
    },
    patterns: [{ type: "regex", value: LGPD_MENTION }],
    negation_scope: "document",
    negated_by: [
      /bases?\s+lega(l|is)/i,
      /hip[óo]teses?\s+lega(l|is)/i,
      /leg[íi]timo\s+interesse/i,
      /execu[çc][ãa]o\s+(de|do)\s+contrato/i,
      /art(igo|\.)?\s*7/i,
    ],
  },
  {
    id: "br.lgpd.consent_generic",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "consent_model",
    severity: "high",
    title_i18n: {
      en: "Generic or blanket consent (LGPD)",
      pt: "Consentimento genérico (LGPD)",
      es: "Consentimiento genérico (LGPD)",
    },
    explanation_i18n: {
      en: "LGPD art. 8 §4 makes generic authorizations void: consent must refer to specific, stated purposes. This clause asks for consent for broad or open-ended uses.",
      pt: "Pelo art. 8º, §4º da LGPD, autorizações genéricas são nulas: o consentimento deve se referir a finalidades determinadas. Esta cláusula pede consentimento para usos amplos ou em aberto.",
      es: "Según el art. 8 §4 de la LGPD, las autorizaciones genéricas son nulas: el consentimiento debe referirse a finalidades determinadas.",
    },
    patterns: [
      { type: "regex", value: /(consente|autoriza|concorda)\w*.{0,120}(quaisquer|todas\s+as|diversas)\s+(finalidades|fins|prop[óo]sitos|usos)/i },
      { type: "regex", value: /para\s+(quaisquer|todos\s+os|outros)\s+(fins|finalidades|prop[óo]sitos)(\s+que\s+(julgar|entender)\w*)?/i },
      { type: "phrase", value: "consentimento para todas as finalidades" },
    ],
  },
  {
    id: "br.lgpd.sensitive_data",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "data_collection",
    severity: "high",
    title_i18n: {
      en: "Sensitive personal data processed (LGPD)",
      pt: "Tratamento de dados pessoais sensíveis (LGPD)",
      es: "Tratamiento de datos personales sensibles (LGPD)",
    },
    explanation_i18n: {
      en: "The document mentions sensitive data (health, biometrics, religion, ethnicity, sexual life, political opinion, genetic data). LGPD art. 11 limits these to specific bases, usually specific and highlighted consent.",
      pt: "O documento menciona dados sensíveis (saúde, biometria, religião, origem racial, vida sexual, opinião política, dados genéticos). O art. 11 da LGPD restringe esse tratamento a hipóteses específicas, em regra com consentimento específico e destacado.",
      es: "El documento menciona datos sensibles. El art. 11 de la LGPD restringe su tratamiento a hipótesis específicas, normalmente con consentimiento específico y destacado.",
    },
    patterns: [
      { type: "regex", value: /dados\s+(pessoais\s+)?sens[íi]veis/i },
      { type: "regex", value: /(origem\s+racial|[ée]tnica|convic[çc][ãa]o\s+religiosa|opini[ãa]o\s+pol[íi]tica|filia[çc][ãa]o\s+a\s+sindicato|vida\s+sexual|dados?\s+gen[ée]tico|dados?\s+biom[ée]tric|dados?\s+referentes?\s+[àa]\s+sa[úu]de)/i },
    ],
    negated_by: [
      /n[ãa]o\s+(coletamos|tratamos)\s+dados\s+(pessoais\s+)?sens[íi]veis/i,
    ],
  },
  {
    id: "br.lgpd.international_transfer",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "cross_border",
    severity: "medium",
    title_i18n: {
      en: "International transfer without stated safeguards (LGPD)",
      pt: "Transferência internacional sem garantias informadas (LGPD)",
      es: "Transferencia internacional sin garantías informadas (LGPD)",
    },
    explanation_i18n: {
      en: "Data may be transferred abroad. LGPD art. 33 only allows it with an adequacy decision, standard contractual clauses approved by the ANPD, or another listed safeguard, and none is mentioned.",
      pt: "Os dados podem ser transferidos para o exterior. O art. 33 da LGPD só permite isso com país de nível adequado, cláusulas-padrão aprovadas pela ANPD ou outra garantia prevista, e nenhuma é mencionada.",
      es: "Los datos pueden transferirse al exterior. El art. 33 de la LGPD solo lo permite con garantías específicas, y ninguna se menciona.",
    },
    patterns: [
      { type: "regex", value: /transfer[êe]ncia\s+internacional/i },
      { type: "regex", value: /(transferid|armazenad|processad)\w*.{0,60}(no\s+exterior|fora\s+do\s+brasil|outros\s+pa[íi]ses)/i },
    ],
    negation_scope: "document",
    negated_by: [
      /cl[áa]usulas[\s-]+padr[ãa]o/i,
      /cl[áa]usulas\s+contratuais\s+(padr[ãa]o|espec[íi]ficas)/i,
      /n[íi]vel\s+(de\s+prote[çc][ãa]o\s+)?adequado/i,
      /art(igo|\.)?\s*33/i,
      /normas\s+corporativas\s+globais/i,
    ],
  },
  {
    id: "br.lgpd.children_no_parental_consent",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "children_minors",
    severity: "high",
    title_i18n: {
      en: "Children's data without parental consent (LGPD)",
      pt: "Dados de crianças sem consentimento dos pais (LGPD)",
      es: "Datos de niños sin consentimiento de los padres (LGPD)",
    },
    explanation_i18n: {
      en: "The service may process children's data. LGPD art. 14 requires specific consent from at least one parent or legal guardian, which the document does not mention.",
      pt: "O serviço pode tratar dados de crianças. O art. 14 da LGPD exige consentimento específico de pelo menos um dos pais ou do responsável legal, o que o documento não menciona.",
      es: "El servicio puede tratar datos de niños. El art. 14 de la LGPD exige consentimiento específico de al menos uno de los padres o tutor legal.",
    },
    patterns: [
      { type: "regex", value: /\bcrian[çc]as?\b/i },
      { type: "regex", value: /menores\s+de\s+(1[0-8]|idade)/i },
    ],
    negation_scope: "document",
    negated_by: [
      /consentimento.{0,120}(pais|respons[áa]vel\s+legal|respons[áa]veis)/i,
      /(pais|respons[áa]vel\s+legal).{0,120}(consentimento|autoriza[çc][ãa]o)/i,
      /n[ãa]o\s+([ée]\s+destinad|se\s+destina|coletamos).{0,80}(crian[çc]as|menores)/i,
    ],
  },
  {
    id: "br.lgpd.no_anpd_reference",
    version: "0.2.0",
    jurisdiction: ["BR"],
    category: "user_rights",
    severity: "low",
    title_i18n: {
      en: "No mention of the right to petition the ANPD",
      pt: "Sem menção ao direito de peticionar à ANPD",
      es: "Sin mención del derecho a acudir a la ANPD",
    },
    explanation_i18n: {
      en: "LGPD art. 18 §1 gives data subjects the right to petition the national authority (ANPD). The document cites the LGPD but does not mention this channel.",
      pt: "O art. 18, §1º da LGPD garante ao titular o direito de peticionar à Autoridade Nacional de Proteção de Dados (ANPD). O documento cita a LGPD, mas não menciona esse canal.",
      es: "El art. 18 §1 de la LGPD otorga el derecho de acudir a la autoridad nacional (ANPD). El documento no lo menciona.",
    },
    patterns: [{ type: "regex", value: LGPD_MENTION }],
    negation_scope: "document",
    negated_by: [/\banpd\b/i, /autoridade\s+nacional\s+de\s+prote[çc][ãa]o\s+de\s+dados/i],
  },
];
