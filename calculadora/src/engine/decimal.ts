/**
 * Aritmética decimal exata para o cálculo jurídico.
 *
 * Valores são guardados como inteiro (BigInt) + número de casas decimais. Não há `number`
 * (ponto flutuante) em nenhuma conta de dinheiro ou fator. O arredondamento é sempre
 * "meio para longe do zero" (ROUND_HALF_UP do Python Decimal), igual ao motor do ContaLegal.
 */

const DECIMAL_RE = /^([+-])?(\d+)(?:\.(\d+))?$/;

export class Dec {
  private constructor(
    /** Valor inteiro escalado: o número real é units / 10^scale. */
    readonly units: bigint,
    readonly scale: number
  ) {}

  static readonly ZERO = new Dec(0n, 0);
  static readonly ONE = new Dec(1n, 0);
  static readonly HUNDRED = new Dec(100n, 0);

  /** Lê "1234.56", "-0.73", "10". Aceita vírgula decimal ("1.234,56" não: só um separador). */
  static parse(text: string): Dec {
    const m = DECIMAL_RE.exec(text.trim().replace(",", "."));
    if (!m) throw new RangeError(`Número inválido: "${text}"`);
    const frac = m[3] ?? "";
    const units = BigInt((m[2] ?? "0") + frac);
    return new Dec(m[1] === "-" ? -units : units, frac.length);
  }

  static fromInt(n: number): Dec {
    if (!Number.isSafeInteger(n)) throw new RangeError(`Inteiro inválido: ${n}`);
    return new Dec(BigInt(n), 0);
  }

  private aligned(other: Dec): [bigint, bigint, number] {
    const scale = Math.max(this.scale, other.scale);
    return [this.units * 10n ** BigInt(scale - this.scale), other.units * 10n ** BigInt(scale - other.scale), scale];
  }

  add(other: Dec): Dec {
    const [a, b, s] = this.aligned(other);
    return new Dec(a + b, s);
  }

  sub(other: Dec): Dec {
    const [a, b, s] = this.aligned(other);
    return new Dec(a - b, s);
  }

  mul(other: Dec): Dec {
    return new Dec(this.units * other.units, this.scale + other.scale);
  }

  /** Divide por 10^n sem perda (só muda a escala). */
  shift(n: number): Dec {
    return new Dec(this.units, this.scale + n);
  }

  /** Divisão arredondada para `scale` casas (meio para longe do zero). */
  div(other: Dec, scale: number): Dec {
    if (other.units === 0n) throw new RangeError("Divisão por zero");
    // this / other = (a / 10^sa) / (b / 10^sb); queremos q / 10^scale.
    let num = this.units * 10n ** BigInt(scale + other.scale);
    let den = other.units * 10n ** BigInt(this.scale);
    if (den < 0n) { num = -num; den = -den; }
    return new Dec(roundDiv(num, den), scale);
  }

  /** Arredonda para `scale` casas decimais (meio para longe do zero). */
  round(scale: number): Dec {
    if (scale >= this.scale) return new Dec(this.units * 10n ** BigInt(scale - this.scale), scale);
    return new Dec(roundDiv(this.units, 10n ** BigInt(this.scale - scale)), scale);
  }

  cmp(other: Dec): number {
    const [a, b] = this.aligned(other);
    return a < b ? -1 : a > b ? 1 : 0;
  }

  isZero(): boolean {
    return this.units === 0n;
  }

  isNegative(): boolean {
    return this.units < 0n;
  }

  /** Texto com exatamente `this.scale` casas, ponto decimal: "1234.50". */
  toString(): string {
    const neg = this.units < 0n;
    const digits = (neg ? -this.units : this.units).toString().padStart(this.scale + 1, "0");
    const int = digits.slice(0, digits.length - this.scale);
    const frac = this.scale ? "." + digits.slice(digits.length - this.scale) : "";
    return (neg ? "-" : "") + int + frac;
  }

  /** Formato brasileiro com `scale` casas: "1.234,50". */
  toBR(scale = 2): string {
    const [int = "0", frac] = this.round(scale).toString().split(".");
    const neg = int.startsWith("-");
    const grouped = (neg ? int.slice(1) : int).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + grouped + (frac ? "," + frac : "");
  }
}

/** num / den arredondado, meio para longe do zero. `den` > 0. */
function roundDiv(num: bigint, den: bigint): bigint {
  const neg = num < 0n;
  const abs = neg ? -num : num;
  const q = abs / den;
  const r = abs % den;
  const rounded = r * 2n >= den ? q + 1n : q;
  return neg ? -rounded : rounded;
}

/** "R$ 1.234,56" */
export function brl(value: Dec): string {
  return "R$ " + value.toBR(2);
}
