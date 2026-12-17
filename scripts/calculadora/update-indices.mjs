/**
 * Gera calculadora/data/indices.json com as séries mensais do Banco Central (SGS).
 *
 *   NODE_USE_ENV_PROXY=1 node scripts/calculadora/update-indices.mjs [ano-inicial]
 *
 * (NODE_USE_ENV_PROXY só é necessário atrás de proxy.) Meses ainda não encerrados ficam fora.
 *
 * Rodar antes de cada versão da calculadora: os dados embutidos são o que funciona sem rede.
 * Cada resposta passa pela mesma validação estrita que a extensão usa (parseRespostaBcb).
 * Sem dependências: usa fetch do Node 22.
 */
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { INDICES, bcbUrl, parseRespostaBcb, soMesesEncerrados } from "../../calculadora/src/engine/bcb.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "calculadora/data/indices.json");
const anoIni = Number(process.argv[2] ?? 2000);
const hoje = new Date();
const anoFim = hoje.getUTCFullYear();

const series = {};

for (const indice of INDICES) {
  // Começa do zero: a série vem inteira do BCB (os dados anteriores podem ter vindo de outra fonte).
  const serie = {};
  // O SGS limita o intervalo por consulta; pedimos de 10 em 10 anos.
  for (let ano = anoIni; ano <= anoFim; ano += 10) {
    const ate = Math.min(ano + 9, anoFim);
    const url = bcbUrl(indice, `01/01/${ano}`, `31/12/${ate}`);
    const resp = await fetch(url, { headers: { accept: "application/json" }, redirect: "error" });
    if (resp.status === 404) continue; // série sem dados no intervalo
    if (!resp.ok) throw new Error(`${indice} ${ano}-${ate}: HTTP ${resp.status}`);
    Object.assign(serie, parseRespostaBcb(await resp.json()));
  }
  series[indice] = Object.fromEntries(
    Object.entries(soMesesEncerrados(serie, hoje)).sort(([a], [b]) => a.localeCompare(b))
  );
  const chaves = Object.keys(series[indice]);
  console.log(`${indice.padEnd(8)} ${chaves.length} meses (${chaves[0]} a ${chaves[chaves.length - 1]})`);
}

const saida = {
  fonte: "Banco Central do Brasil — Sistema Gerenciador de Séries Temporais (SGS)",
  geradoEm: hoje.toISOString().slice(0, 10),
  series,
};
writeFileSync(OUT, JSON.stringify(saida, null, 1) + "\n");
console.log(`→ ${OUT}`);
