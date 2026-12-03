// file: examples/1.8/exercises/ex-shake/utils/index.mts
// A small "utils" library written the way many older ones are: one default object
// holding every helper, and a registration that runs on import.
function formatCents(cents: number, currency: string): string {
  const units = Math.trunc(cents / 100);
  const rest = String(cents % 100).padStart(2, "0"); // 5 -> "05"
  return `${units}.${rest} ${currency}`;
}

function formatPercent(bps: number): string {
  return `${bps / 100}%`; // basis points: 1900 -> "19%"
}

function parseCents(text: string): number {
  const match = /^(\d+)\.(\d{2})$/.exec(text);
  if (match === null) throw new RangeError(`not an amount: ${text}`);
  return Number(match[1]) * 100 + Number(match[2]);
}

function sumCents(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function padOrderId(id: number): string {
  return `A-${String(id).padStart(4, "0")}`; // 7 -> "A-0007"
}

function slugify(text: string): string {
  return text.trim().toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}

function registerFormats(): void {
  console.log("utils: formats registered"); // stands in for a plugin registration
}

registerFormats(); // runs whenever any code imports this module

export default { formatCents, formatPercent, parseCents, sumCents, padOrderId, slugify };
