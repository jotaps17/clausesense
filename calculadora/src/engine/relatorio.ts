/** Texto e CSV do resultado, para copiar ou juntar aos autos. Funções puras, testáveis. */
import { brl } from "./decimal";
import type { ResultadoCalculo, ResultadoCdaMt, ResultadoCorrecao } from "./calculo";
import { variacaoPct } from "./calculo";
import { competenciaBR, dataBR } from "./periodo";

const AVISO = "Cálculo de apoio, sem valor de laudo. Confira índices, datas e critérios da decisão.";

export function resumoCalculo(r: ResultadoCalculo, geradoEm: string): string {
  const c = r.correcao;
  const linhas = [
    "ATUALIZAÇÃO DE DÉBITO JUDICIAL",
    `Índice: ${c.indice} | Correção: ${dataBR(c.dataIni)} a ${dataBR(c.dataFim)} (${c.parcelas.length} meses)`,
    `Principal: ${brl(r.valorPrincipal)}`,
    `+ Correção monetária: ${brl(r.valorCorrigido.sub(r.valorPrincipal))} (fator ${c.fatorAcumulado}, variação ${variacaoPct(c.fatorAcumulado).toBR(4)}%)`,
    `= Valor corrigido: ${brl(r.valorCorrigido)}`,
    `+ Juros de mora: ${brl(r.valorJuros)} (${r.juros.meses} meses × ${r.juros.taxaAm.toBR(2)}% a.m., de ${dataBR(r.juros.dataIni)} a ${dataBR(r.juros.dataFim)})`,
    `= Subtotal: ${brl(r.subtotal)}`,
  ];
  if (!r.multa.isZero()) linhas.push(`+ Multa: ${brl(r.multa)}`);
  if (!r.honorarios.isZero()) linhas.push(`+ Honorários: ${brl(r.honorarios)}`);
  if (!r.despesas.isZero()) linhas.push(`+ Despesas: ${brl(r.despesas)}`);
  linhas.push(`TOTAL ATUALIZADO: ${brl(r.total)}`, "", ...r.avisos, `Índices: BCB/SGS (dados de ${geradoEm}). ${AVISO}`);
  return linhas.join("\n");
}

export function resumoCdaMt(r: ResultadoCdaMt, geradoEm: string): string {
  const linhas = ["ATUALIZAÇÃO DE CDA — ESTADO DE MATO GROSSO", `Valor original: ${brl(r.valorOriginal)}`];
  for (const f of r.fases) {
    linhas.push(
      `${f.nome}: ${dataBR(f.dataIni)} a ${dataBR(f.dataFim)} (${f.correcao.parcelas.length} meses) — ` +
        `${brl(f.valorEntrada)} → ${brl(f.valorSaida)}` +
        (f.juros ? ` (juros ${f.juros.meses} meses: ${brl(f.juros.valor)})` : "") +
        ` — ${f.fundamento}`
    );
  }
  linhas.push(
    `VALOR ATUALIZADO: ${brl(r.valorAtualizado)} (fator ${r.fatorTotal})`,
    "",
    `Índices: BCB/SGS (dados de ${geradoEm}). ${AVISO}`
  );
  return linhas.join("\n");
}

/** CSV com ponto e vírgula e vírgula decimal (abre direto no Excel em português). */
export function memoriaCsv(correcoes: ResultadoCorrecao[]): string {
  const linhas = ["Indice;Competencia;Variacao (%);Fator;Saldo inicial (R$);Saldo final (R$)"];
  for (const c of correcoes) {
    for (const p of c.parcelas) {
      linhas.push([
        c.indice, competenciaBR(p.competencia), p.taxaPct.toBR(Math.max(2, p.taxaPct.scale)),
        p.fator.toBR(8), p.valorInicio.toBR(2), p.valorFim.toBR(2),
      ].join(";").replace(/\./g, "")); // sem separador de milhar
    }
  }
  return linhas.join("\r\n") + "\r\n";
}

