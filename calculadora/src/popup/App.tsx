import { render } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { Dec, brl } from "../engine/decimal";
import { INDICES, type IndiceId } from "../engine/bcb";
import {
  ErroCalculo, type ResultadoCalculo, type ResultadoCdaMt, type ResultadoCorrecao,
  calcular, calcularCdaMt, ultimaCompetencia, variacaoPct,
} from "../engine/calculo";
import { competenciaBR, dataBR, parseData } from "../engine/periodo";
import { memoriaCsv, resumoCalculo, resumoCdaMt } from "../engine/relatorio";
import { carregarIndices, type InfoIndices } from "../shared/indices";
import { RASCUNHO_VAZIO, type Rascunho, lerRascunho, salvarRascunho, limparRascunho } from "../shared/rascunho";
import { api } from "../shared/api";
import { lerPercentual, lerValor } from "../shared/entrada";

const emAba = new URLSearchParams(location.search).has("aba");

type Resultado =
  | { tipo: "judicial"; r: ResultadoCalculo; texto: string }
  | { tipo: "cda"; r: ResultadoCdaMt; texto: string };

function valorOpcional(texto: string): Dec | undefined {
  return texto.trim() ? lerValor(texto) : undefined;
}

function lerData(texto: string, campo: string) {
  try {
    return parseData(texto);
  } catch {
    throw new ErroCalculo(`Preencha ${campo} com uma data válida.`);
  }
}

function executar(f: Rascunho, info: InfoIndices): Resultado {
  if (f.aba === "cda") {
    const r = calcularCdaMt(info.tabela, lerValor(f.cdaValor), lerData(f.cdaIni, "a data inicial"), lerData(f.cdaFim, "a data final"));
    return { tipo: "cda", r, texto: resumoCdaMt(r, info.geradoEm) };
  }
  const pct = (ativo: boolean, p: string, base: "condenacao" | "causa", causa: string, nome: string) => {
    if (!ativo) return undefined;
    const valorCausa = base === "causa" ? valorOpcional(causa) : undefined;
    if (base === "causa" && !valorCausa) throw new ErroCalculo(`Informe o valor da causa para ${nome}.`);
    return { percentual: lerPercentual(p || "0"), base, valorCausa };
  };
  const r = calcular(info.tabela, {
    valorPrincipal: lerValor(f.valor),
    indice: f.indice,
    dataIniCorrecao: lerData(f.ini, "o início da correção"),
    dataFimCorrecao: lerData(f.fim, "o fim da correção"),
    taxaJurosAm: lerPercentual(f.juros || "0"),
    dataIniJuros: f.jurosIni ? lerData(f.jurosIni, "o início dos juros") : undefined,
    dataFimJuros: f.jurosFim ? lerData(f.jurosFim, "o fim dos juros") : undefined,
    multa: pct(f.multaAtiva, f.multaPct, f.multaBase, f.valorCausa, "a multa"),
    honorarios: pct(f.honAtivo, f.honPct, f.honBase, f.valorCausa, "os honorários"),
    despesas: valorOpcional(f.despesas),
  });
  return { tipo: "judicial", r, texto: resumoCalculo(r, info.geradoEm) };
}

function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + conteudo], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function App() {
  const [info, setInfo] = useState<InfoIndices>();
  const [f, setF] = useState<Rascunho>(RASCUNHO_VAZIO);
  const [res, setRes] = useState<Resultado>();
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [memoria, setMemoria] = useState(false);

  useEffect(() => {
    carregarIndices().then(setInfo).catch(() => setErro("Não foi possível carregar os índices."));
    lerRascunho().then(setF);
  }, []);

  const set = <K extends keyof Rascunho>(k: K, v: Rascunho[K]) => {
    const novo = { ...f, [k]: v };
    setF(novo);
    setRes(undefined);
    salvarRascunho(novo);
  };

  const disponivel = useMemo(() => {
    if (!info) return "";
    const i: IndiceId = f.aba === "cda" ? "SELIC" : f.indice;
    const u = ultimaCompetencia(info.tabela, i);
    return u ? `${i} disponível até ${competenciaBR(u)}` : `Sem dados de ${i}`;
  }, [info, f.aba, f.indice]);

  function onCalcular(e: Event) {
    e.preventDefault();
    if (!info) return;
    setErro("");
    setCopiado(false);
    try {
      setRes(executar(f, info));
    } catch (err) {
      setRes(undefined);
      setErro(err instanceof ErroCalculo ? err.message : "Não foi possível calcular. Confira os campos.");
    }
  }

  function limpar() {
    limparRascunho();
    setF(RASCUNHO_VAZIO);
    setRes(undefined);
    setErro("");
  }

  async function copiar(texto: string) {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
  }

  const correcoes: ResultadoCorrecao[] = res ? (res.tipo === "cda" ? res.r.fases.map((x) => x.correcao) : [res.r.correcao]) : [];

  return (
    <div class={emAba ? "app aba" : "app"}>
      <header>
        <h1>Calculadora Jurídica</h1>
        <div class="acoes-topo">
          {!emAba && (
            <button type="button" class="link" onClick={() => api.tabs.create({ url: api.runtime.getURL("popup/index.html?aba=1") })}>
              Abrir em aba
            </button>
          )}
          <button type="button" class="link" onClick={() => api.runtime.openOptionsPage()}>Índices</button>
        </div>
      </header>

      <nav class="abas" role="tablist">
        <button type="button" role="tab" aria-selected={f.aba === "judicial"} onClick={() => set("aba", "judicial")}>Débito judicial</button>
        <button type="button" role="tab" aria-selected={f.aba === "cda"} onClick={() => set("aba", "cda")}>CDA — MT</button>
      </nav>

      <form onSubmit={onCalcular} autoComplete="off">
        {f.aba === "judicial" ? (
          <>
            <div class="linha">
              <label>Valor principal (R$)<input inputMode="decimal" required value={f.valor} onInput={(e) => set("valor", e.currentTarget.value)} placeholder="10.000,00" /></label>
              <label>Índice
                <select value={f.indice} onChange={(e) => set("indice", e.currentTarget.value as IndiceId)}>
                  {INDICES.map((i) => <option value={i}>{i}</option>)}
                </select>
              </label>
            </div>
            <div class="linha">
              <label>Correção de<input type="date" required value={f.ini} onInput={(e) => set("ini", e.currentTarget.value)} /></label>
              <label>até<input type="date" required value={f.fim} onInput={(e) => set("fim", e.currentTarget.value)} /></label>
            </div>
            <div class="linha">
              <label>Juros (% a.m.)<input inputMode="decimal" value={f.juros} onInput={(e) => set("juros", e.currentTarget.value)} placeholder="1" /></label>
              <label>Juros desde<input type="date" value={f.jurosIni} onInput={(e) => set("jurosIni", e.currentTarget.value)} title="Em branco: início da correção" /></label>
              <label>até<input type="date" value={f.jurosFim} onInput={(e) => set("jurosFim", e.currentTarget.value)} title="Em branco: fim da correção" /></label>
            </div>
            <details open={f.multaAtiva || f.honAtivo || !!f.despesas}>
              <summary>Multa, honorários e despesas</summary>
              <div class="linha">
                <label class="check"><input type="checkbox" checked={f.multaAtiva} onChange={(e) => set("multaAtiva", e.currentTarget.checked)} />Multa</label>
                <label>%<input inputMode="decimal" value={f.multaPct} disabled={!f.multaAtiva} onInput={(e) => set("multaPct", e.currentTarget.value)} /></label>
                <label>sobre
                  <select value={f.multaBase} disabled={!f.multaAtiva} onChange={(e) => set("multaBase", e.currentTarget.value as Rascunho["multaBase"])}>
                    <option value="condenacao">valor atualizado</option>
                    <option value="causa">valor da causa</option>
                  </select>
                </label>
              </div>
              <div class="linha">
                <label class="check"><input type="checkbox" checked={f.honAtivo} onChange={(e) => set("honAtivo", e.currentTarget.checked)} />Honorários</label>
                <label>%<input inputMode="decimal" value={f.honPct} disabled={!f.honAtivo} onInput={(e) => set("honPct", e.currentTarget.value)} /></label>
                <label>sobre
                  <select value={f.honBase} disabled={!f.honAtivo} onChange={(e) => set("honBase", e.currentTarget.value as Rascunho["honBase"])}>
                    <option value="condenacao">condenação</option>
                    <option value="causa">valor da causa</option>
                  </select>
                </label>
              </div>
              <div class="linha">
                <label>Valor da causa (R$)<input inputMode="decimal" value={f.valorCausa} onInput={(e) => set("valorCausa", e.currentTarget.value)} placeholder="só se a base for a causa" /></label>
                <label>Despesas (R$)<input inputMode="decimal" value={f.despesas} onInput={(e) => set("despesas", e.currentTarget.value)} placeholder="custas, perícia" /></label>
              </div>
            </details>
          </>
        ) : (
          <>
            <p class="nota">IGP-DI + 1% a.m. até abr/2021, IPCA + 1% a.m. até fev/2024 e Selic a partir de mar/2024, aplicados automaticamente.</p>
            <div class="linha">
              <label>Valor da CDA (R$)<input inputMode="decimal" required value={f.cdaValor} onInput={(e) => set("cdaValor", e.currentTarget.value)} placeholder="15.000,00" /></label>
            </div>
            <div class="linha">
              <label>Atualizar de<input type="date" required value={f.cdaIni} onInput={(e) => set("cdaIni", e.currentTarget.value)} /></label>
              <label>até<input type="date" required value={f.cdaFim} onInput={(e) => set("cdaFim", e.currentTarget.value)} /></label>
            </div>
          </>
        )}
        <div class="botoes">
          <button type="submit" class="primario" disabled={!info}>Calcular</button>
          <button type="button" onClick={limpar}>Limpar</button>
          <span class="disponivel">{disponivel}</span>
        </div>
      </form>

      {erro && <p class="erro" role="alert">{erro}</p>}

      {res && (
        <section class="resultado" aria-live="polite">
          {res.tipo === "judicial" ? <Judicial r={res.r} /> : <Cda r={res.r} />}
          <div class="botoes">
            <button type="button" onClick={() => copiar(res.texto)}>{copiado ? "Copiado" : "Copiar resumo"}</button>
            <button type="button" onClick={() => baixar("memoria-de-calculo.csv", memoriaCsv(correcoes), "text/csv;charset=utf-8")}>Exportar CSV</button>
            <button type="button" class="link" onClick={() => setMemoria(!memoria)}>{memoria ? "Ocultar" : "Ver"} memória de cálculo</button>
          </div>
          {memoria && <Memoria correcoes={correcoes} />}
        </section>
      )}

      <footer>Ferramenta de apoio, sem valor de laudo. Confira índices, datas e critérios da decisão. Nada sai do seu navegador.</footer>
    </div>
  );
}

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: Dec; forte?: boolean }) {
  return <div class={forte ? "item forte" : "item"}><span>{rotulo}</span><span>{brl(valor)}</span></div>;
}

function Judicial({ r }: { r: ResultadoCalculo }) {
  const c = r.correcao;
  return (
    <>
      <Linha rotulo="Principal" valor={r.valorPrincipal} />
      <Linha rotulo={`+ Correção (${c.indice}, ${c.parcelas.length} meses, ${variacaoPct(c.fatorAcumulado).toBR(2)}%)`} valor={r.valorCorrigido.sub(r.valorPrincipal)} />
      <Linha rotulo={`+ Juros (${r.juros.meses} meses × ${r.juros.taxaAm.toBR(2)}%)`} valor={r.valorJuros} />
      {!r.multa.isZero() && <Linha rotulo="+ Multa" valor={r.multa} />}
      {!r.honorarios.isZero() && <Linha rotulo="+ Honorários" valor={r.honorarios} />}
      {!r.despesas.isZero() && <Linha rotulo="+ Despesas" valor={r.despesas} />}
      <Linha rotulo="Total atualizado" valor={r.total} forte />
      <p class="detalhe">Fator {c.fatorAcumulado.toBR(8)} · correção de {competenciaBR(c.parcelas[0]?.competencia ?? "")} a {competenciaBR(c.parcelas[c.parcelas.length - 1]?.competencia ?? "")}, incluindo as duas pontas · juros de {dataBR(r.juros.dataIni)} a {dataBR(r.juros.dataFim)}</p>
      {r.avisos.map((a) => <p class="aviso">{a}</p>)}
    </>
  );
}

function Cda({ r }: { r: ResultadoCdaMt }) {
  return (
    <>
      <Linha rotulo="Valor original" valor={r.valorOriginal} />
      {r.fases.map((fase) => (
        <div class="fase">
          <Linha rotulo={`${fase.nome} (${fase.correcao.parcelas.length} meses)`} valor={fase.valorSaida} />
          <p class="detalhe">{dataBR(fase.dataIni)} a {dataBR(fase.dataFim)}{fase.juros ? ` · juros ${brl(fase.juros.valor)}` : ""} · {fase.fundamento}</p>
        </div>
      ))}
      <Linha rotulo="Valor atualizado" valor={r.valorAtualizado} forte />
      <p class="detalhe">Fator total {r.fatorTotal.toBR(8)}</p>
    </>
  );
}

function Memoria({ correcoes }: { correcoes: ResultadoCorrecao[] }) {
  return (
    <div class="memoria">
      <table>
        <thead><tr><th>Índice</th><th>Mês</th><th>Variação %</th><th>Fator</th><th>Saldo</th></tr></thead>
        <tbody>
          {correcoes.flatMap((c) => c.parcelas.map((p) => (
            <tr><td>{c.indice}</td><td>{competenciaBR(p.competencia)}</td><td>{p.taxaPct.toBR(Math.max(2, p.taxaPct.scale))}</td><td>{p.fator.toBR(8)}</td><td>{p.valorFim.toBR(2)}</td></tr>
          )))}
        </tbody>
      </table>
    </div>
  );
}

render(<App />, document.getElementById("app")!);
