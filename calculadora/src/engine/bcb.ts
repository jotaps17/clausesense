/**
 * Séries do Banco Central (SGS) usadas pela calculadora e validação estrita das respostas.
 *
 * Este arquivo não importa nada: é usado tanto pela extensão quanto pelo script que gera
 * os índices embutidos (scripts/calculadora/update-indices.mjs).
 */

export const INDICES = ["IPCA", "IPCA-E", "IPCA-15", "INPC", "IGP-M", "IGP-DI", "SELIC", "TR"] as const;
export type IndiceId = (typeof INDICES)[number];

/** Código de cada índice no SGS/BCB. */
export const SERIES_BCB: Record<IndiceId, number> = {
  IPCA: 433,
  "IPCA-E": 10764,
  "IPCA-15": 7478, // mensal (10773, usado no ContaLegal, é a série anual)
  INPC: 188,
  "IGP-M": 189,
  "IGP-DI": 190,
  SELIC: 4390, // Selic acumulada no mês
  TR: 7811, // TR mensal, primeiro dia do mês (226, usado no ContaLegal, é diária)
};

/** Único endereço que a extensão pode consultar. */
export const BCB_ORIGIN = "https://api.bcb.gov.br";

export function bcbUrl(indice: IndiceId, dataInicial: string, dataFinal: string): string {
  const q = new URLSearchParams({ formato: "json", dataInicial, dataFinal });
  return `${BCB_ORIGIN}/dados/serie/bcdata.sgs.${SERIES_BCB[indice]}/dados?${q.toString()}`;
}

/** Mapa "AAAA-MM" → variação mensal em %, como texto decimal ("0.35", "-0.73"). */
export type SerieMensal = Record<string, string>;

/** Variação mensal plausível: até 3 dígitos inteiros e 6 decimais, com sinal. */
export const TAXA_RE = /^-?\d{1,3}(\.\d{1,6})?$/;
/** Chave de competência "AAAA-MM" entre 1990 e 2099. */
export const COMPETENCIA_RE = /^(199\d|20\d\d)-(0[1-9]|1[0-2])$/;
const DATA_BCB_RE = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(199\d|20\d\d)$/;

/** Maior número de pontos aceito de uma resposta (≈ 40 anos de dados mensais). */
export const MAX_PONTOS = 500;

/**
 * Converte a resposta JSON do SGS em SerieMensal. Recusa qualquer coisa fora do formato
 * esperado ([{ "data": "dd/mm/aaaa", "valor": "0.35" }, ...]) em vez de tentar aproveitar.
 */
export function parseRespostaBcb(json: unknown): SerieMensal {
  if (!Array.isArray(json)) throw new Error("Resposta do BCB fora do formato esperado.");
  if (json.length > MAX_PONTOS) throw new Error("Resposta do BCB grande demais.");
  const serie: SerieMensal = {};
  for (const item of json) {
    if (typeof item !== "object" || item === null) throw new Error("Item inválido na resposta do BCB.");
    const { data, valor } = item as Record<string, unknown>;
    if (typeof data !== "string" || typeof valor !== "string") throw new Error("Item inválido na resposta do BCB.");
    const d = DATA_BCB_RE.exec(data);
    const v = valor.trim();
    if (!d || !TAXA_RE.test(v)) throw new Error(`Valor inválido na resposta do BCB: ${data.slice(0, 12)}`);
    serie[`${d[3]}-${d[2]}`] = v;
  }
  return serie;
}

/**
 * Remove o mês corrente e os futuros: a Selic do mês em curso é publicada parcial e mudaria
 * depois. Só entram competências já encerradas em `hoje`.
 */
export function soMesesEncerrados(serie: SerieMensal, hoje: Date): SerieMensal {
  const atual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  return Object.fromEntries(Object.entries(serie).filter(([k]) => k < atual));
}

/** Mantém só pares válidos; usado ao ler dados guardados ou embutidos. */
export function sanitizeSerie(raw: unknown): SerieMensal {
  const out: SerieMensal = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (COMPETENCIA_RE.test(k) && typeof v === "string" && TAXA_RE.test(v)) out[k] = v;
  }
  return out;
}
