// file: examples/1.8/shaking-listed/lib/format.mts
export function formatCents(cents: number, currency: string): string {
  const units = Math.trunc(cents / 100);
  const rest = String(cents % 100).padStart(2, "0"); // 5 -> "05"
  return `${units}.${rest} ${currency}`;
}
