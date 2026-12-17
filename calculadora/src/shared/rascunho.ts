/**
 * Rascunho do formulário, para não perder o que foi digitado quando o popup fecha.
 *
 * Fica só em storage.session: na memória do navegador, apagado ao fechá-lo. Nada do cálculo
 * vai para o disco nem sai do navegador.
 */
import { INDICES, type IndiceId } from "../engine/bcb";
import { api } from "./api";

const CHAVE = "calc_rascunho";

export interface Rascunho {
  aba: "judicial" | "cda";
  valor: string;
  indice: IndiceId;
  ini: string;
  fim: string;
  juros: string;
  jurosIni: string;
  jurosFim: string;
  multaAtiva: boolean;
  multaPct: string;
  multaBase: "condenacao" | "causa";
  honAtivo: boolean;
  honPct: string;
  honBase: "condenacao" | "causa";
  valorCausa: string;
  despesas: string;
  cdaValor: string;
  cdaIni: string;
  cdaFim: string;
}

export const RASCUNHO_VAZIO: Rascunho = {
  aba: "judicial", valor: "", indice: "IPCA-E", ini: "", fim: "", juros: "1", jurosIni: "", jurosFim: "",
  multaAtiva: false, multaPct: "10", multaBase: "condenacao", honAtivo: false, honPct: "10", honBase: "condenacao",
  valorCausa: "", despesas: "", cdaValor: "", cdaIni: "", cdaFim: "",
};

const TEXTO_MAX = 40;

/** Aceita só os campos conhecidos, com o tipo certo e tamanho limitado. */
export function sanitizeRascunho(raw: unknown): Rascunho {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const out = { ...RASCUNHO_VAZIO } as Record<string, unknown>;
  for (const [k, padrao] of Object.entries(RASCUNHO_VAZIO)) {
    const v = r[k];
    if (typeof padrao === "boolean" && typeof v === "boolean") out[k] = v;
    if (typeof padrao === "string" && typeof v === "string") out[k] = v.slice(0, TEXTO_MAX);
  }
  const s = out as unknown as Rascunho;
  if (s.aba !== "judicial" && s.aba !== "cda") s.aba = "judicial";
  if (!(INDICES as readonly string[]).includes(s.indice)) s.indice = RASCUNHO_VAZIO.indice;
  if (s.multaBase !== "causa") s.multaBase = "condenacao";
  if (s.honBase !== "causa") s.honBase = "condenacao";
  return s;
}

export async function lerRascunho(): Promise<Rascunho> {
  if (!api.storage.session) return RASCUNHO_VAZIO;
  return sanitizeRascunho((await api.storage.session.get(CHAVE))[CHAVE]);
}

export function salvarRascunho(r: Rascunho): void {
  api.storage.session?.set({ [CHAVE]: r }).catch(() => undefined);
}

export function limparRascunho(): void {
  api.storage.session?.remove(CHAVE).catch(() => undefined);
}
