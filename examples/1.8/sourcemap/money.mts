// file: examples/1.8/sourcemap/money.mts
// Parses "12.50" into 1250 cents; rejects anything else.
export function parseCents(text: string): number {
  const match = /^(\d+)\.(\d{2})$/.exec(text);
  if (match === null) {
    throw new Error(`not an amount: ${text}`);
  }
  return Number(match[1]) * 100 + Number(match[2]);
}
