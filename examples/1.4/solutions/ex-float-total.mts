// file: examples/1.4/solutions/ex-float-total.mts
// Solution to "Guided: one cent off" (Section 1.4.10), from the starter
// examples/1.4/exercises/ex-float-total.mts. Exports only; the demo is in
// ex-float-total-demo.mts.
const TAX_BPS = 825; // 8.25% in basis points: 825 / 10,000

// "24.95" -> 2495 cents, from the digits alone: no double ever holds the price
export function parseCents(text: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (match === null) throw new RangeError(`not a price: "${text}"`);
  const [, whole = "", fraction = ""] = match;
  const cents = Number(whole + fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) throw new RangeError(`not a price: "${text}"`);
  return cents;
}

// numerator / denominator rounded half to even (copied from Section 1.4.5)
function roundHalfEven(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError(`not safe integers: ${numerator} / ${denominator}`);
  }
  if (denominator <= 0) throw new RangeError(`bad denominator: ${denominator}`);
  const n = BigInt(numerator);
  const d = BigInt(denominator);
  const quotient = n / d; // truncates toward zero
  const twiceRest = 2n * (n % d < 0n ? -(n % d) : n % d);
  const odd = quotient % 2n !== 0n;
  const away = twiceRest > d || (twiceRest === d && odd);
  return Number(away ? quotient + (n < 0n ? -1n : 1n) : quotient);
}

export interface Totals {
  readonly subtotal: number; // all amounts in cents
  readonly tax: number;
  readonly total: number;
}

export function checkoutTotals(prices: readonly string[]): Totals {
  const subtotal = prices.reduce((sum, text) => sum + parseCents(text), 0);
  const tax = roundHalfEven(subtotal * TAX_BPS, 10_000); // 412.5 is a tie: 412
  return { subtotal, tax, total: subtotal + tax };
}
