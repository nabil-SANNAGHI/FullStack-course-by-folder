// file: examples/1.8/solutions/ex-shake/utils/index.mts
// Solution to "Challenge: shake the utils" (Section 1.8.10): every helper is a named
// export, and the registration runs only when the app calls init().
export function formatCents(cents: number, currency: string): string {
  const units = Math.trunc(cents / 100);
  const rest = String(cents % 100).padStart(2, "0"); // 5 -> "05"
  return `${units}.${rest} ${currency}`;
}

export function formatPercent(bps: number): string {
  return `${bps / 100}%`; // basis points: 1900 -> "19%"
}

export function parseCents(text: string): number {
  const match = /^(\d+)\.(\d{2})$/.exec(text);
  if (match === null) throw new RangeError(`not an amount: ${text}`);
  return Number(match[1]) * 100 + Number(match[2]);
}

export function sumCents(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function padOrderId(id: number): string {
  return `A-${String(id).padStart(4, "0")}`; // 7 -> "A-0007"
}

export function slugify(text: string): string {
  return text.trim().toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}

// Explicit: importing this module now does nothing but define its exports.
export function init(): void {
  console.log("utils: formats registered"); // stands in for a plugin registration
}
