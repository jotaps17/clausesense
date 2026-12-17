/** Datas e competências (mês/ano) sem `Date`, para não depender de fuso horário. */

export interface Data {
  ano: number;
  mes: number; // 1–12
  dia: number; // 1–31
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Lê "AAAA-MM-DD" (valor de <input type="date">). */
export function parseData(text: string): Data {
  const m = ISO_RE.exec(text.trim());
  if (!m) throw new RangeError(`Data inválida: "${text}"`);
  const ano = Number(m[1]), mes = Number(m[2]), dia = Number(m[3]);
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  if (ano < 1990 || ano > 2099 || mes < 1 || mes > 12 || dia < 1 || dia > diasNoMes) {
    throw new RangeError(`Data inválida: "${text}"`);
  }
  return { ano, mes, dia };
}

export function data(ano: number, mes: number, dia = 1): Data {
  return { ano, mes, dia };
}

export function cmpData(a: Data, b: Data): number {
  return a.ano - b.ano || a.mes - b.mes || a.dia - b.dia;
}

export function minData(a: Data, b: Data): Data {
  return cmpData(a, b) <= 0 ? a : b;
}

export function maxData(a: Data, b: Data): Data {
  return cmpData(a, b) >= 0 ? a : b;
}

/** "AAAA-MM" */
export function competencia(ano: number, mes: number): string {
  return `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}`;
}

/** "MM/AAAA" */
export function competenciaBR(chave: string): string {
  const [ano, mes] = chave.split("-");
  return `${mes}/${ano}`;
}

/** "DD/MM/AAAA" */
export function dataBR(d: Data): string {
  return `${String(d.dia).padStart(2, "0")}/${String(d.mes).padStart(2, "0")}/${d.ano}`;
}

/** Competências de `ini` a `fim`, inclusive as duas pontas (o dia é ignorado). */
export function competenciasEntre(ini: Data, fim: Data): string[] {
  const out: string[] = [];
  let ano = ini.ano, mes = ini.mes;
  while (ano < fim.ano || (ano === fim.ano && mes <= fim.mes)) {
    out.push(competencia(ano, mes));
    if (++mes > 12) { mes = 1; ano++; }
  }
  return out;
}

/** Meses entre as datas, contando mês a mês e ignorando o dia: jan→mar = 2, jan→jan = 0. */
export function mesesEntre(ini: Data, fim: Data): number {
  return (fim.ano - ini.ano) * 12 + (fim.mes - ini.mes);
}
