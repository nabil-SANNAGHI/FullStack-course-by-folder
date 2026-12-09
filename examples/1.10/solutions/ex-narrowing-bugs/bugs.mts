// file: examples/1.10/solutions/ex-narrowing-bugs/bugs.mts
export function describeStock(stock: number | undefined): string {
  if (stock === undefined) return "unknown";
  return stock > 0 ? "in stock" : "out of stock";
}

export function isPlainObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

interface Card {
  readonly last4: string;
  readonly reference?: string;
}
interface Transfer {
  readonly iban: string;
  readonly reference: string;
}
export type Payment = Card | Transfer;

export function describePayment(payment: Payment): string {
  if ("iban" in payment) return `bank transfer ${payment.reference}`;
  return `card ending ${payment.last4}`;
}

export function totalOf(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  const items: unknown[] = value;
  let sum = 0;
  for (const item of items) {
    if (typeof item !== "number") return 0;
    sum += item;
  }
  return sum;
}
