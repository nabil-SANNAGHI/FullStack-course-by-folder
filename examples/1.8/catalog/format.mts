// file: examples/1.8/catalog/format.mts
// Formats integer cents as text. This module prints nothing.
export function formatCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  return `${whole}.${String(cents % 100).padStart(2, "0")} EUR`;
}
