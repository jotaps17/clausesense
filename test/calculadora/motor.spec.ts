import { Dec } from "../../calculadora/src/engine/decimal";
import {
  ErroCalculo, type TabelaIndices, calcular, calcularCdaMt, calcularCorrecao, calcularJurosSimples,
} from "../../calculadora/src/engine/calculo";
import { competenciasEntre, data, mesesEntre, parseData } from "../../calculadora/src/engine/periodo";
import { memoriaCsv, resumoCalculo } from "../../calculadora/src/engine/relatorio";

const d = Dec.parse;

describe("Dec", () => {
  it("arredonda meio para longe do zero, como ROUND_HALF_UP do Python", () => {
    expect(d("2.345").round(2).toString()).toBe("2.35");
    expect(d("2.344").round(2).toString()).toBe("2.34");
    expect(d("-2.345").round(2).toString()).toBe("-2.35");
    expect(d("0.005").round(2).toString()).toBe("0.01");
  });

  it("não tem erro de ponto flutuante", () => {
    expect(d("0.1").add(d("0.2")).toString()).toBe("0.3");
    expect(d("1.1").mul(d("1.1")).toString()).toBe("1.21");
  });

  it("divide com arredondamento", () => {
    expect(d("2").div(d("3"), 8).toString()).toBe("0.66666667");
    expect(d("-1").div(d("8"), 2).toString()).toBe("-0.13");
    expect(() => d("1").div(Dec.ZERO, 2)).toThrow();
  });

  it("formata em reais", () => {
    expect(d("1234567.891").toBR(2)).toBe("1.234.567,89");
    expect(d("-0.5").toBR(2)).toBe("-0,50");
    expect(d("100").toBR(2)).toBe("100,00");
  });

  it("recusa texto que não é número", () => {
    for (const t of ["", "abc", "1e5", "1.2.3", "--1", "Infinity", "NaN"]) expect(() => d(t)).toThrow();
  });
});

describe("períodos", () => {
  it("lê só datas reais", () => {
    expect(parseData("2024-02-29")).toEqual({ ano: 2024, mes: 2, dia: 29 });
    for (const t of ["2023-02-29", "2024-13-01", "2024-00-10", "24-01-01", "1980-01-01", ""]) {
      expect(() => parseData(t)).toThrow();
    }
  });

  it("conta competências incluindo as duas pontas e juros mês a mês", () => {
    expect(competenciasEntre(data(2023, 11, 20), data(2024, 2, 3))).toEqual(["2023-11", "2023-12", "2024-01", "2024-02"]);
    expect(mesesEntre(data(2024, 1, 31), data(2024, 3, 1))).toBe(2);
    expect(mesesEntre(data(2024, 1, 1), data(2024, 1, 31))).toBe(0);
  });
});

const tabela: TabelaIndices = {
  geradoEm: "teste",
  series: {
    IPCA: { "2021-05": "0.83", "2024-01": "0.42", "2024-02": "0.83", "2024-03": "0.16" },
    "IPCA-E": { "2024-01": "0.31", "2024-02": "0.78", "2024-03": "0.36", "2024-08": "0.19", "2024-09": "0.13" },
    "IGP-DI": { "2021-04": "2.22", "2021-05": "3.40" },
    SELIC: { "2024-03": "0.83", "2024-04": "0.89" },
  },
};

describe("correção e juros", () => {
  it("aplica o fator mês a mês com saldo arredondado a cada mês", () => {
    const r = calcularCorrecao(tabela, d("1000.00"), data(2024, 1, 1), data(2024, 3, 31), "IPCA");
    // Saldo: 1000 × 1,0042 = 1004,20; × 1,0083 = 1012,53486 → 1012,53; × 1,0016 = 1014,150048 → 1014,15
    // Fator: 1,0042 × 1,0083 × 1,0016, arredondado a 8 casas a cada mês
    expect(r.parcelas.map((p) => p.valorFim.toString())).toEqual(["1004.20", "1012.53", "1014.15"]);
    expect(r.fatorAcumulado.toString()).toBe("1.01415492");
  });

  it("aceita variação negativa", () => {
    const t: TabelaIndices = { geradoEm: "", series: { "IGP-M": { "2023-06": "-1.93" } } };
    expect(calcularCorrecao(t, d("100"), data(2023, 6, 1), data(2023, 6, 1), "IGP-M").valorCorrigido.toString()).toBe("98.07");
  });

  it("explica quando falta índice", () => {
    expect(() => calcularCorrecao(tabela, d("1"), data(2024, 3, 1), data(2024, 5, 1), "IPCA")).toThrow(
      /IPCA sem valor para 04\/2024\. Os dados disponíveis vão até 03\/2024/
    );
    expect(() => calcularCorrecao(tabela, d("1"), data(2024, 3, 1), data(2024, 3, 1), "TR")).toThrow(/Não há dados/);
  });

  it("juros simples sobre a base", () => {
    const j = calcularJurosSimples(d("1000.00"), d("0.5"), data(2024, 1, 15), data(2024, 4, 2));
    expect(j.meses).toBe(3);
    expect(j.valor.toString()).toBe("15.00");
  });

  it("valida os parâmetros", () => {
    const base = { valorPrincipal: d("100"), dataIniCorrecao: data(2024, 1, 1), dataFimCorrecao: data(2024, 2, 1), indice: "IPCA" as const, taxaJurosAm: d("1") };
    expect(() => calcular(tabela, { ...base, valorPrincipal: d("0") })).toThrow(ErroCalculo);
    expect(() => calcular(tabela, { ...base, dataFimCorrecao: data(2023, 12, 1) })).toThrow(ErroCalculo);
    expect(() => calcular(tabela, { ...base, taxaJurosAm: d("-1") })).toThrow(ErroCalculo);
    expect(() => calcular(tabela, { ...base, honorarios: { percentual: d("10"), base: "causa" } })).toThrow(/valor da causa/);
    expect(() => calcular(tabela, { ...base, despesas: d("-5") })).toThrow(ErroCalculo);
  });

  it("avisa sobre juros fixos depois da Lei 14.905/2024", () => {
    const p = { valorPrincipal: d("100"), indice: "IPCA-E" as const, taxaJurosAm: d("1") };
    const depois = calcular(tabela, { ...p, dataIniCorrecao: data(2024, 8, 1), dataFimCorrecao: data(2024, 9, 30) });
    expect(depois.avisos.join(" ")).toMatch(/Lei 14\.905\/2024/);
    const antes = calcular(tabela, { ...p, dataIniCorrecao: data(2024, 1, 1), dataFimCorrecao: data(2024, 3, 1) });
    expect(antes.avisos).toEqual([]);
    const semJuros = calcular(tabela, { ...p, taxaJurosAm: d("0"), dataIniCorrecao: data(2024, 8, 1), dataFimCorrecao: data(2024, 9, 30) });
    expect(semJuros.avisos).toEqual([]);
  });
});

describe("CDA-MT", () => {
  it("não pula o mês de transição quando o início não é dia 1 (o original pulava)", () => {
    const r = calcularCdaMt(tabela, d("1000.00"), data(2021, 4, 15), data(2021, 5, 20));
    expect(r.fases.map((f) => f.indice)).toEqual(["IGP-DI", "IPCA"]);
    expect(r.fases[0]!.correcao.parcelas.map((p) => p.competencia)).toEqual(["2021-04"]);
    expect(r.fases[1]!.correcao.parcelas.map((p) => p.competencia)).toEqual(["2021-05"]);
  });

  it("começa direto na Selic depois de mar/2024", () => {
    const r = calcularCdaMt(tabela, d("1000.00"), data(2024, 3, 10), data(2024, 4, 5));
    expect(r.fases).toHaveLength(1);
    expect(r.fases[0]!.juros).toBeUndefined();
    // 1000 × 1.0083 = 1008.30; × 1.0089 = 1017.27387 → 1017.27
    expect(r.valorAtualizado.toString()).toBe("1017.27");
  });
});

describe("relatório", () => {
  const r = calcular(tabela, {
    valorPrincipal: d("1234.56"), dataIniCorrecao: data(2024, 1, 1), dataFimCorrecao: data(2024, 3, 1), indice: "IPCA", taxaJurosAm: d("1"),
  });

  it("resume em texto com valores em reais", () => {
    const t = resumoCalculo(r, "2026-12-17");
    expect(t).toContain("Principal: R$ 1.234,56");
    expect(t).toContain("TOTAL ATUALIZADO: R$ " + r.total.toBR(2));
    expect(t).toContain("sem valor de laudo");
  });

  it("gera CSV para Excel em português", () => {
    const csv = memoriaCsv([r.correcao]).split("\r\n");
    expect(csv[0]).toBe("Indice;Competencia;Variacao (%);Fator;Saldo inicial (R$);Saldo final (R$)");
    expect(csv[1]).toBe("IPCA;01/2024;0,42;1,00420000;1234,56;1239,75");
    expect(csv).toHaveLength(5); // cabeçalho + 3 meses + linha vazia final
  });
});
