// file: examples/1.4/solutions/ex-allocate-discount.mts
// Solution to "Challenge: split a discount" (Section 1.4.10), from the starter
// examples/1.4/exercises/ex-allocate-discount.mts. Exports only; the demo is in
// ex-allocate-discount-demo.mts.

// numerator / denominator rounded half to even (copied from Section 1.4.5)
export function roundHalfEven(numerator: number, denominator: number): number {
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

// Splits total in proportion to weights so the shares add up to total exactly
// (largest-remainder allocation, copied from Section 1.4.5). Weights are
// non-negative safe integers.
export function allocate(total: number, weights: readonly number[]): number[] {
  if (!Number.isSafeInteger(total)) throw new RangeError(`not a safe integer: ${total}`);
  if (total < 0) return allocate(-total, weights).map((share) => 0 - share); // not -0
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (!weights.every(Number.isSafeInteger) || sum <= 0) {
    throw new RangeError(`bad weights: ${weights.join(", ")}`);
  }
  const t = BigInt(total);
  const s = BigInt(sum);
  const shares = weights.map((weight) => Number((t * BigInt(weight)) / s)); // floor
  const rests = weights.map((weight) => (t * BigInt(weight)) % s);
  let left = total - shares.reduce((acc, share) => acc + share, 0); // units to give
  while (left > 0) {
    let best = 0; // index of the largest remainder; a tie keeps the earlier line
    for (let i = 1; i < rests.length; i++) {
      if ((rests[i] ?? 0n) > (rests[best] ?? 0n)) best = i;
    }
    shares[best] = (shares[best] ?? 0) + 1;
    rests[best] = -1n; // one extra unit per share at most
    left -= 1;
  }
  return shares;
}

// Round once, for the whole order, then split that amount across the lines
export function lineDiscounts(lines: readonly number[], rateBps: number): number[] {
  const subtotal = lines.reduce((acc, line) => acc + line, 0);
  return allocate(roundHalfEven(subtotal * rateBps, 10_000), lines);
}
