// file: examples/1.8/money-kit/src/format.mts
// The subpath entry point "money-kit/format" (the "./format" key of "exports").
export function formatCents(cents: number, currency: string): string {
  const units = Math.trunc(cents / 100);
  const rest = String(cents % 100).padStart(2, "0"); // 5 -> "05"
  return `${units}.${rest} ${currency}`;
}
