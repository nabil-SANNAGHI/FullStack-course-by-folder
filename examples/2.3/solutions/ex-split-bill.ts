// file: examples/2.3/solutions/ex-split-bill.ts
// Splits a total in integer minor units by integer weights so the parts sum exactly.
// BigInt keeps total * weight exact even when it exceeds Number.MAX_SAFE_INTEGER.
export function splitBill(totalCents: number, weights: readonly number[]): number[] {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError(`total must be a non-negative safe integer: ${totalCents}`);
  }
  if (weights.some((w) => !Number.isSafeInteger(w) || w < 0)) {
    throw new RangeError("weights must be non-negative safe integers");
  }
  const total = BigInt(totalCents);
  const big = weights.map((w) => BigInt(w));
  const sum = big.reduce((a, b) => a + b, 0n);
  if (sum === 0n) throw new RangeError("weights must not all be zero");

  const parts = big.map((w) => (total * w) / sum); // BigInt division floors
  const remainders = big.map((w, index) => ({ index, rest: (total * w) % sum }));
  let leftover = total - parts.reduce((a, b) => a + b, 0n);
  // Largest remainder first; equal remainders go to the earlier payer.
  remainders.sort((a, b) => {
    if (a.rest === b.rest) return a.index - b.index;
    return a.rest > b.rest ? -1 : 1;
  });
  for (const { index } of remainders) {
    if (leftover === 0n) break;
    parts[index] = (parts[index] ?? 0n) + 1n;
    leftover -= 1n;
  }
  return parts.map((p) => Number(p));
}
