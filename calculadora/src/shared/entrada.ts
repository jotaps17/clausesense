/** Leitura dos campos digitados pelo usuário. */
import { Dec } from "../engine/decimal";
import { ErroCalculo } from "../engine/calculo";

/**
 * Valor em reais: aceita "1.234,56", "1234,56", "10.000" e "1234.56". Um ponto seguido de
 * exatamente três dígitos é tratado como separador de milhar, como se escreve no Brasil.
 */
export function lerValor(texto: string): Dec {
  const t = texto.trim().replace(/^R\$\s*/, "");
  const brasileiro = t.includes(",") || /\.\d{3}(\.|$)/.test(t);
  return lerNumero(brasileiro ? t.replace(/\./g, "").replace(",", ".") : t, texto, "1.234,56");
}

/** Percentual: vírgula ou ponto são sempre a casa decimal ("0,5", "0.125"). */
export function lerPercentual(texto: string): Dec {
  return lerNumero(texto.trim().replace("%", "").trim().replace(",", "."), texto, "0,5");
}

function lerNumero(normal: string, original: string, exemplo: string): Dec {
  if (normal.length > 20) throw new ErroCalculo(`Número longo demais: "${original.slice(0, 24)}…".`);
  try {
    return Dec.parse(normal);
  } catch {
    throw new ErroCalculo(`Número inválido: "${original}". Use, por exemplo, ${exemplo}.`);
  }
}
