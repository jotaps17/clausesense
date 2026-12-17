import { INDICES, SERIES_BCB } from "../engine/bcb";
import { competenciaBR } from "../engine/periodo";
import { atualizarIndices, carregarIndices, pedirPermissaoBcb, removerIndicesBaixados, temPermissaoBcb } from "../shared/indices";

const corpo = document.querySelector("#tabela tbody")!;
const origem = document.getElementById("origem")!;
const status = document.getElementById("status")!;
const btnAtualizar = document.getElementById("atualizar") as HTMLButtonElement;
const btnRemover = document.getElementById("remover") as HTMLButtonElement;

function celula(texto: string): HTMLTableCellElement {
  const td = document.createElement("td");
  td.textContent = texto; // nunca innerHTML
  return td;
}

function dataHora(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("pt-BR");
}

async function mostrar(): Promise<void> {
  const info = await carregarIndices();
  corpo.replaceChildren(
    ...INDICES.map((i) => {
      const chaves = Object.keys(info.tabela.series[i] ?? {}).sort();
      const tr = document.createElement("tr");
      tr.append(
        celula(i), celula(String(SERIES_BCB[i])),
        celula(chaves[0] ? competenciaBR(chaves[0]) : "—"),
        celula(chaves.length ? competenciaBR(chaves[chaves.length - 1]!) : "sem dados")
      );
      return tr;
    })
  );
  origem.textContent =
    `Dados embutidos gerados em ${info.geradoEm.split("-").reverse().join("/")}.` +
    (info.baixadoEm ? ` Meses mais recentes baixados em ${dataHora(info.baixadoEm)}.` : "");
  btnRemover.disabled = !info.baixadoEm && !(await temPermissaoBcb());
}

function avisar(texto: string, erro = false): void {
  status.textContent = texto;
  status.className = erro ? "erro" : "nota";
}

btnAtualizar.addEventListener("click", async () => {
  btnAtualizar.disabled = true;
  try {
    if (!(await temPermissaoBcb()) && !(await pedirPermissaoBcb())) {
      avisar("Permissão não concedida. Os cálculos continuam com os índices embutidos.");
      return;
    }
    avisar("Consultando o Banco Central…");
    const novos = await atualizarIndices();
    const total = Object.values(novos).reduce((a, b) => a + b, 0);
    avisar(total ? `Pronto: ${total} meses novos.` : "Nenhum mês novo publicado além dos que já estavam disponíveis.");
  } catch (err) {
    avisar(`Não foi possível atualizar: ${err instanceof Error ? err.message : "erro desconhecido"}. Os índices embutidos continuam valendo.`, true);
  } finally {
    btnAtualizar.disabled = false;
    await mostrar();
  }
});

btnRemover.addEventListener("click", async () => {
  await removerIndicesBaixados();
  avisar("Meses baixados apagados e permissão revogada.");
  await mostrar();
});

mostrar().catch(() => avisar("Não foi possível ler os índices.", true));
