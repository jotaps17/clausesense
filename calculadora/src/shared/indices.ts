/**
 * Índices usados nos cálculos: os embutidos no pacote, mais os meses posteriores que o
 * usuário baixou do Banco Central (opcional, em Configurações).
 *
 * O que vem da rede só acrescenta meses depois do último embutido; nunca substitui dados
 * do pacote. Tudo é validado ao baixar e de novo ao ler do armazenamento.
 */
import embutidos from "../../data/indices.json";
import { BCB_ORIGIN, INDICES, type IndiceId, type SerieMensal, bcbUrl, parseRespostaBcb, sanitizeSerie, soMesesEncerrados } from "../engine/bcb";
import type { TabelaIndices } from "../engine/calculo";
import { api } from "./api";

const CHAVE = "calc_indices_baixados";
export const PERMISSAO_BCB: chrome.permissions.Permissions = { origins: [`${BCB_ORIGIN}/*`] };
const TEMPO_LIMITE_MS = 15_000;
const TAMANHO_MAXIMO = 200_000; // caracteres por resposta

interface Baixados {
  atualizadoEm: string; // ISO
  series: Partial<Record<IndiceId, SerieMensal>>;
}

function tabelaEmbutida(): TabelaIndices {
  const raw = embutidos as { geradoEm?: unknown; series?: Record<string, unknown> };
  const series: TabelaIndices["series"] = {};
  for (const i of INDICES) series[i] = sanitizeSerie(raw.series?.[i]);
  return { geradoEm: typeof raw.geradoEm === "string" ? raw.geradoEm : "", series };
}

const EMBUTIDA = tabelaEmbutida();

function ultima(serie: SerieMensal | undefined): string {
  return Object.keys(serie ?? {}).sort().pop() ?? "";
}

function sanitizeBaixados(raw: unknown): Baixados | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.atualizadoEm !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(r.atualizadoEm)) return undefined;
  const fonte = (typeof r.series === "object" && r.series !== null ? r.series : {}) as Record<string, unknown>;
  const series: Baixados["series"] = {};
  for (const i of INDICES) {
    const limite = ultima(EMBUTIDA.series[i]);
    series[i] = Object.fromEntries(Object.entries(sanitizeSerie(fonte[i])).filter(([k]) => k > limite));
  }
  return { atualizadoEm: r.atualizadoEm, series };
}

export interface InfoIndices {
  tabela: TabelaIndices;
  geradoEm: string;
  baixadoEm?: string;
}

/** Tabela pronta para o cálculo: embutidos + meses baixados (se houver). */
export async function carregarIndices(): Promise<InfoIndices> {
  const baixados = sanitizeBaixados((await api.storage.local.get(CHAVE))[CHAVE]);
  const series: TabelaIndices["series"] = {};
  for (const i of INDICES) series[i] = { ...EMBUTIDA.series[i], ...baixados?.series[i] };
  return { tabela: { geradoEm: EMBUTIDA.geradoEm, series }, geradoEm: EMBUTIDA.geradoEm, baixadoEm: baixados?.atualizadoEm };
}

export function temPermissaoBcb(): Promise<boolean> {
  return api.permissions.contains(PERMISSAO_BCB);
}

/** Precisa ser chamado a partir de um clique do usuário. */
export function pedirPermissaoBcb(): Promise<boolean> {
  return api.permissions.request(PERMISSAO_BCB);
}

async function baixarSerie(indice: IndiceId, de: string, ate: string): Promise<SerieMensal> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TEMPO_LIMITE_MS);
  try {
    const resp = await fetch(bcbUrl(indice, de, ate), {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: { accept: "application/json" },
      signal: ctrl.signal,
    });
    if (resp.status === 404) return {};
    if (!resp.ok) throw new Error(`${indice}: o Banco Central respondeu ${resp.status}.`);
    const texto = await resp.text();
    if (texto.length > TAMANHO_MAXIMO) throw new Error(`${indice}: resposta grande demais.`);
    return parseRespostaBcb(JSON.parse(texto));
  } finally {
    clearTimeout(timer);
  }
}

function dataBcb(chave: string): string {
  const [ano, mes] = chave.split("-");
  return `01/${mes}/${ano}`;
}

/**
 * Baixa do Banco Central os meses posteriores aos embutidos e guarda no navegador.
 * Envia ao BCB apenas o código da série e o intervalo de datas: nenhum dado do cálculo.
 */
export async function atualizarIndices(hoje = new Date()): Promise<Record<IndiceId, number>> {
  if (!(await temPermissaoBcb())) throw new Error("Sem permissão para consultar o Banco Central.");
  const fim = `${String(hoje.getDate()).padStart(2, "0")}/${String(hoje.getMonth() + 1).padStart(2, "0")}/${hoje.getFullYear()}`;
  const series: Baixados["series"] = {};
  const contagem = {} as Record<IndiceId, number>;
  for (const i of INDICES) {
    const limite = ultima(EMBUTIDA.series[i]);
    // Sem dados embutidos: busca os últimos 10 anos.
    const inicio = limite ? dataBcb(limite) : `01/01/${hoje.getFullYear() - 9}`;
    const serie = soMesesEncerrados(await baixarSerie(i, inicio, fim), hoje);
    series[i] = Object.fromEntries(Object.entries(serie).filter(([k]) => k > limite));
    contagem[i] = Object.keys(series[i]!).length;
  }
  const baixados: Baixados = { atualizadoEm: new Date().toISOString(), series };
  await api.storage.local.set({ [CHAVE]: baixados });
  return contagem;
}

/** Apaga os índices baixados e devolve a permissão de acesso ao BCB. */
export async function removerIndicesBaixados(): Promise<void> {
  await api.storage.local.remove(CHAVE);
  await api.permissions.remove(PERMISSAO_BCB);
}
