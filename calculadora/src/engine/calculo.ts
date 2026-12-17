/**
 * Motor de cálculo judicial: correção monetária, juros de mora, multa, honorários e
 * atualização de CDA do Estado de Mato Grosso.
 *
 * Porte em TypeScript do motor Python do ContaLegal (calculolegal/engine), com as mesmas
 * convenções e a mesma precisão. Testado contra resultados do motor original em
 * test/calculadora/referencia.spec.ts.
 *
 * Convenções (iguais ao original):
 *  - Correção: fator mensal = 1 + taxa/100, arredondado a 8 casas; inclui o mês inicial e o
 *    mês final; saldo arredondado a 2 casas a cada mês; fator acumulado a 8 casas.
 *  - Juros simples: base × taxa/100 × meses, com meses contados mês a mês (jan→mar = 2).
 *  - Juros incidem sobre o valor já corrigido.
 */
import { Dec } from "./decimal";
import type { IndiceId, SerieMensal } from "./bcb";
import {
  type Data, cmpData, competenciaBR, competenciasEntre, data, dataBR, maxData, mesesEntre, minData,
} from "./periodo";

const CASAS_FATOR = 8;
const CASAS_VALOR = 2;

export class ErroCalculo extends Error {}

// ─── Tabela de índices ───────────────────────────────────────────────────────

export interface TabelaIndices {
  /** Quando os dados embutidos foram gerados (ISO). */
  geradoEm: string;
  series: Partial<Record<IndiceId, SerieMensal>>;
}

export function ultimaCompetencia(tabela: TabelaIndices, indice: IndiceId): string | undefined {
  const chaves = Object.keys(tabela.series[indice] ?? {}).sort();
  return chaves[chaves.length - 1];
}

function taxasDoPeriodo(tabela: TabelaIndices, indice: IndiceId, ini: Data, fim: Data): [string, Dec][] {
  const serie = tabela.series[indice] ?? {};
  return competenciasEntre(ini, fim).map((c) => {
    const taxa = serie[c];
    if (taxa === undefined) {
      const ultima = ultimaCompetencia(tabela, indice);
      throw new ErroCalculo(
        `${indice} sem valor para ${competenciaBR(c)}. ` +
          (ultima ? `Os dados disponíveis vão até ${competenciaBR(ultima)}.` : "Não há dados deste índice.") +
          " Atualize os índices (link Índices, no topo) ou ajuste o período."
      );
    }
    return [c, Dec.parse(taxa)];
  });
}

// ─── Correção monetária ──────────────────────────────────────────────────────

export interface ParcelaCorrecao {
  competencia: string; // "AAAA-MM"
  taxaPct: Dec;
  fator: Dec;
  valorInicio: Dec;
  valorFim: Dec;
}

export interface ResultadoCorrecao {
  indice: IndiceId;
  dataIni: Data;
  dataFim: Data;
  valorOriginal: Dec;
  valorCorrigido: Dec;
  fatorAcumulado: Dec;
  parcelas: ParcelaCorrecao[];
}

export function variacaoPct(fator: Dec): Dec {
  return fator.sub(Dec.ONE).mul(Dec.HUNDRED).round(4);
}

export function calcularCorrecao(
  tabela: TabelaIndices, valor: Dec, dataIni: Data, dataFim: Data, indice: IndiceId
): ResultadoCorrecao {
  if (cmpData(dataFim, dataIni) < 0) throw new ErroCalculo("A data final da correção é anterior à inicial.");
  let fatorAcumulado = Dec.ONE;
  let corrente = valor;
  const parcelas: ParcelaCorrecao[] = [];
  for (const [comp, taxaPct] of taxasDoPeriodo(tabela, indice, dataIni, dataFim)) {
    const fator = Dec.ONE.add(taxaPct.shift(2)).round(CASAS_FATOR);
    const valorInicio = corrente;
    corrente = corrente.mul(fator).round(CASAS_VALOR);
    fatorAcumulado = fatorAcumulado.mul(fator).round(CASAS_FATOR);
    parcelas.push({ competencia: comp, taxaPct, fator, valorInicio, valorFim: corrente });
  }
  return { indice, dataIni, dataFim, valorOriginal: valor, valorCorrigido: corrente, fatorAcumulado, parcelas };
}

// ─── Juros de mora ───────────────────────────────────────────────────────────

export interface ResultadoJuros {
  dataIni: Data;
  dataFim: Data;
  base: Dec;
  taxaAm: Dec;
  meses: number;
  valor: Dec;
}

export function calcularJurosSimples(base: Dec, taxaAm: Dec, dataIni: Data, dataFim: Data): ResultadoJuros {
  if (cmpData(dataFim, dataIni) < 0) throw new ErroCalculo("A data final dos juros é anterior à inicial.");
  const meses = mesesEntre(dataIni, dataFim);
  const valor = base.mul(taxaAm).shift(2).mul(Dec.fromInt(meses)).round(CASAS_VALOR);
  return { dataIni, dataFim, base, taxaAm, meses, valor };
}

// ─── Débito judicial completo ────────────────────────────────────────────────

export interface Percentual {
  percentual: Dec;
  /** "condenacao" (multa: valor atualizado) ou "causa" (valor da causa corrigido). */
  base: "condenacao" | "causa";
  valorCausa?: Dec;
}

export interface ParametrosCalculo {
  valorPrincipal: Dec;
  dataIniCorrecao: Data;
  dataFimCorrecao: Data;
  indice: IndiceId;
  taxaJurosAm: Dec;
  /** Padrão: data inicial da correção. */
  dataIniJuros?: Data;
  /** Padrão: data final da correção. */
  dataFimJuros?: Data;
  multa?: Percentual;
  honorarios?: Percentual;
  despesas?: Dec;
}

export interface ResultadoCalculo {
  correcao: ResultadoCorrecao;
  juros: ResultadoJuros;
  valorPrincipal: Dec;
  valorCorrigido: Dec;
  valorJuros: Dec;
  subtotal: Dec;
  multa: Dec;
  honorarios: Dec;
  despesas: Dec;
  total: Dec;
  avisos: string[];
}

/** Início da vigência da Lei 14.905/2024 (taxa legal de juros: Selic − IPCA). */
export const VIGENCIA_LEI_14905 = data(2024, 8, 30);

export function validarParametros(p: ParametrosCalculo): void {
  if (p.valorPrincipal.cmp(Dec.ZERO) <= 0) throw new ErroCalculo("O valor principal deve ser maior que zero.");
  if (cmpData(p.dataFimCorrecao, p.dataIniCorrecao) < 0) {
    throw new ErroCalculo("A data final da correção é anterior à inicial.");
  }
  if (p.taxaJurosAm.isNegative()) throw new ErroCalculo("A taxa de juros não pode ser negativa.");
  for (const [nome, item] of [["multa", p.multa], ["honorários", p.honorarios]] as const) {
    if (!item) continue;
    if (item.percentual.isNegative()) throw new ErroCalculo(`O percentual de ${nome} não pode ser negativo.`);
    if (item.base === "causa" && (!item.valorCausa || item.valorCausa.cmp(Dec.ZERO) <= 0)) {
      throw new ErroCalculo(`Informe o valor da causa para calcular ${nome} sobre ele.`);
    }
  }
  if (p.despesas?.isNegative()) throw new ErroCalculo("As despesas não podem ser negativas.");
}

export function calcular(tabela: TabelaIndices, p: ParametrosCalculo): ResultadoCalculo {
  validarParametros(p);
  const avisos: string[] = [];

  // 1. Correção monetária
  const correcao = calcularCorrecao(tabela, p.valorPrincipal, p.dataIniCorrecao, p.dataFimCorrecao, p.indice);
  const valorCorrigido = correcao.valorCorrigido;

  // 2. Juros de mora sobre o valor corrigido
  const juros = calcularJurosSimples(
    valorCorrigido, p.taxaJurosAm, p.dataIniJuros ?? p.dataIniCorrecao, p.dataFimJuros ?? p.dataFimCorrecao
  );
  const subtotal = valorCorrigido.add(juros.valor).round(CASAS_VALOR);
  if (!p.taxaJurosAm.isZero() && juros.meses > 0 && cmpData(juros.dataFim, VIGENCIA_LEI_14905) >= 0) {
    avisos.push(
      `Os juros fixos de ${p.taxaJurosAm.toBR(2)}% a.m. vão até ${dataBR(juros.dataFim)}. ` +
        "Desde a vigência da Lei 14.905/2024 (30/08/2024), salvo taxa fixada na decisão ou no contrato, " +
        "os juros legais seguem a Selic deduzido o IPCA. Confira o que a decisão determina."
    );
  }

  // 3. Multa e 4. honorários
  const causaCorrigida = (valorCausa: Dec) =>
    calcularCorrecao(tabela, valorCausa, p.dataIniCorrecao, p.dataFimCorrecao, p.indice).valorCorrigido;
  const aplicar = (item: Percentual | undefined): Dec => {
    if (!item) return Dec.ZERO;
    const base = item.base === "causa" && item.valorCausa ? causaCorrigida(item.valorCausa) : subtotal;
    return base.mul(item.percentual).shift(2).round(CASAS_VALOR);
  };
  const multa = aplicar(p.multa);
  const honorarios = aplicar(p.honorarios);

  // 5. Total
  const despesas = (p.despesas ?? Dec.ZERO).round(CASAS_VALOR);
  const total = subtotal.add(multa).add(honorarios).add(despesas).round(CASAS_VALOR);

  return {
    correcao, juros, valorPrincipal: p.valorPrincipal, valorCorrigido, valorJuros: juros.valor,
    subtotal, multa, honorarios, despesas, total, avisos,
  };
}

// ─── CDA do Estado de Mato Grosso ────────────────────────────────────────────

// As transições valem por mês. O fim de cada fase é o último dia do mês: o original usava o
// dia 1, e uma CDA com início depois do dia 1 de abr/2021 ou fev/2024 pulava esse mês inteiro.
const FIM_IGPDI = data(2021, 4, 30); // último mês IGP-DI: abr/2021
const INI_IPCA = data(2021, 5, 1); // primeiro mês IPCA: mai/2021
const FIM_IPCA = data(2024, 2, 29); // último mês IPCA: fev/2024
const INI_SELIC = data(2024, 3, 1); // primeiro mês Selic: mar/2024

export interface FaseCdaMt {
  nome: string;
  indice: IndiceId;
  dataIni: Data;
  dataFim: Data;
  valorEntrada: Dec;
  correcao: ResultadoCorrecao;
  /** Ausente na fase Selic, que já inclui os juros. */
  juros?: ResultadoJuros;
  valorSaida: Dec;
  fundamento: string;
}

export interface ResultadoCdaMt {
  valorOriginal: Dec;
  valorAtualizado: Dec;
  fases: FaseCdaMt[];
  fatorTotal: Dec;
}

/**
 * Atualiza uma CDA do Estado de MT pelas três fases legais:
 *  1. IGP-DI + 1% a.m. até abr/2021 (art. 47-A da Lei 7.098/98, redação anterior)
 *  2. IPCA + 1% a.m. de mai/2021 a fev/2024 (Lei 11.329/2021)
 *  3. Selic (correção e juros juntos) a partir de mar/2024 (Lei 12.358/2023, Decreto 762/2024)
 */
export function calcularCdaMt(tabela: TabelaIndices, valorCda: Dec, dataInicio: Data, dataFim: Data): ResultadoCdaMt {
  if (valorCda.cmp(Dec.ZERO) <= 0) throw new ErroCalculo("O valor da CDA deve ser maior que zero.");
  if (cmpData(dataFim, dataInicio) < 0) throw new ErroCalculo("A data final é anterior à inicial.");

  const fases: FaseCdaMt[] = [];
  let valor = valorCda;
  const um = Dec.ONE;

  const faseComJuros = (nome: string, indice: IndiceId, ini: Data, fim: Data, fundamento: string) => {
    const correcao = calcularCorrecao(tabela, valor, ini, fim, indice);
    const juros = calcularJurosSimples(correcao.valorCorrigido, um, ini, fim);
    const valorSaida = correcao.valorCorrigido.add(juros.valor).round(CASAS_VALOR);
    fases.push({ nome, indice, dataIni: ini, dataFim: fim, valorEntrada: valor, correcao, juros, valorSaida, fundamento });
    valor = valorSaida;
  };

  let terminou = false;
  if (cmpData(dataInicio, FIM_IGPDI) <= 0) {
    faseComJuros("Fase 1 — IGP-DI + 1% a.m.", "IGP-DI", dataInicio, minData(dataFim, FIM_IGPDI),
      "Art. 47-A da Lei 7.098/98 (redação anterior à Lei 11.329/2021)");
    terminou = cmpData(dataFim, FIM_IGPDI) <= 0;
  }

  const iniF2 = maxData(dataInicio, INI_IPCA);
  if (!terminou && cmpData(iniF2, FIM_IPCA) <= 0 && cmpData(dataFim, INI_IPCA) >= 0) {
    faseComJuros("Fase 2 — IPCA + 1% a.m.", "IPCA", iniF2, minData(dataFim, FIM_IPCA),
      "Lei 11.329/2021, Portaria SEFAZ-MT 094/2021 e Decreto 916/2021");
    terminou = cmpData(dataFim, FIM_IPCA) <= 0;
  }

  if (!terminou && cmpData(dataFim, INI_SELIC) >= 0) {
    const ini = maxData(dataInicio, INI_SELIC);
    const correcao = calcularCorrecao(tabela, valor, ini, dataFim, "SELIC");
    fases.push({
      nome: "Fase 3 — Selic (correção e juros unificados)", indice: "SELIC", dataIni: ini, dataFim,
      valorEntrada: valor, correcao, valorSaida: correcao.valorCorrigido,
      fundamento: "Lei 12.358/2023 e Decreto 762/2024 (a partir de mar/2024)",
    });
    valor = correcao.valorCorrigido;
  }

  return { valorOriginal: valorCda, valorAtualizado: valor, fases, fatorTotal: valor.div(valorCda, CASAS_FATOR) };
}
