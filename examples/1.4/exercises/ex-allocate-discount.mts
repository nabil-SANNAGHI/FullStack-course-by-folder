// Starter for the exercise "Challenge: split a discount" (Section 1.4.10). Copy this
// file to examples/1.4/solutions/ex-allocate-discount.mts and extend it there.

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

const sum = (values: readonly number[]): number => values.reduce((a, v) => a + v, 0);
const lines = [1995, 1995, 1250]; // line totals in cents
const rateBps = 1000; // 10% in basis points

const orderDiscount = roundHalfEven(sum(lines) * rateBps, 10_000);
// Bug: each line rounded on its own; the roundings do not add up to the order's
const lineDiscounts = lines.map((line) => roundHalfEven(line * rateBps, 10_000));
console.log("order discount", orderDiscount);
console.log("line discounts", lineDiscounts, "sum", sum(lineDiscounts));
