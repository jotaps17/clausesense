/**
 * Paridade com o motor Python do ContaLegal: os mesmos cenários, com o mesmo cache de
 * índices, têm de dar exatamente os mesmos valores. Fixtures geradas por
 * fixtures/gerar_referencia.py.
 */
import ref from "./fixtures/referencia-contalegal.json";
import cache from "./fixtures/indices-contalegal.json";
import { Dec } from "../../calculadora/src/engine/decimal";
import { calcular, calcularCdaMt, type TabelaIndices, variacaoPct } from "../../calculadora/src/engine/calculo";
import { data } from "../../calculadora/src/engine/periodo";

const tabela: TabelaIndices = { geradoEm: "teste", series: cache.series };
const d = Dec.parse;
const igual = (a: Dec, b: string) => expect(a.cmp(d(b))).toBe(0);

type Ref = (typeof ref)["cenario2"];
function confere(r: ReturnType<typeof calcular>, e: Ref) {
  expect(r.correcao.parcelas).toHaveLength(e.correcao.n_meses);
  expect(r.correcao.fatorAcumulado.toString()).toBe(e.correcao.fator_acumulado);
  expect(variacaoPct(r.correcao.fatorAcumulado).toString()).toBe(e.correcao.variacao_pct);
  igual(r.valorCorrigido, e.valor_corrigido);
  expect(r.juros.meses).toBe(e.juros.n_meses);
  igual(r.valorJuros, e.valor_juros);
  igual(r.subtotal, e.subtotal);
  igual(r.multa, e.multa);
  igual(r.honorarios, e.honorarios);
  igual(r.despesas, e.despesas);
  igual(r.total, e.total);
}

describe("paridade com o ContaLegal (Python)", () => {
  it("cenário 1: IPCA-E, juros 1% a.m., sem extras", () => {
    const r = calcular(tabela, {
      valorPrincipal: d("10000.00"), dataIniCorrecao: data(2022, 1, 1), dataFimCorrecao: data(2024, 12, 31),
      indice: "IPCA-E", taxaJurosAm: d("1"),
    });
    confere(r, ref.cenario1);
  });

  it("cenário 2: juros com termo próprio, multa e honorários sobre a condenação, despesas", () => {
    const r = calcular(tabela, {
      valorPrincipal: d("25000.00"), dataIniCorrecao: data(2022, 3, 1), dataFimCorrecao: data(2024, 10, 15),
      indice: "IPCA-E", taxaJurosAm: d("1"), dataIniJuros: data(2022, 6, 10),
      honorarios: { percentual: d("10"), base: "condenacao" },
      multa: { percentual: d("10"), base: "condenacao" },
      despesas: d("350.5"),
    });
    confere(r, ref.cenario2);
  });

  it("cenário 3: multa e honorários sobre o valor da causa corrigido", () => {
    const r = calcular(tabela, {
      valorPrincipal: d("8000"), dataIniCorrecao: data(2023, 1, 1), dataFimCorrecao: data(2024, 6, 1),
      indice: "IPCA-E", taxaJurosAm: d("1"),
      honorarios: { percentual: d("15"), base: "causa", valorCausa: d("12000") },
      multa: { percentual: d("10"), base: "causa", valorCausa: d("12000") },
    });
    confere(r, ref.cenario3_causa);
  });

  it.each([
    ["cda1", data(2019, 1, 1), data(2026, 6, 1)],
    ["cda2", data(2022, 7, 1), data(2025, 3, 1)],
    ["cda3", data(2018, 5, 1), data(2020, 12, 1)],
    ["cda4", data(2024, 5, 1), data(2026, 1, 1)],
  ] as const)("CDA-MT %s", (nome, ini, fim) => {
    const e = ref[nome];
    const r = calcularCdaMt(tabela, d("15432.10"), ini, fim);
    igual(r.valorAtualizado, e.valor_atualizado);
    expect(r.fatorTotal.toString()).toBe(e.fator_total);
    expect(r.fases).toHaveLength(e.fases.length);
    r.fases.forEach((f, i) => {
      const ef = e.fases[i]!;
      expect(f.indice).toBe(ef.indice);
      expect(f.correcao.parcelas).toHaveLength(ef.n_meses);
      expect(f.correcao.fatorAcumulado.toString()).toBe(ef.cm_fator);
      igual(f.valorEntrada, ef.valor_entrada);
      igual(f.valorSaida, ef.valor_saida);
      expect(f.juros ? f.juros.taxaAm.mul(Dec.fromInt(f.juros.meses)).round(2).toString() : "—").toBe(ef.juros_total_pct);
    });
  });
});
