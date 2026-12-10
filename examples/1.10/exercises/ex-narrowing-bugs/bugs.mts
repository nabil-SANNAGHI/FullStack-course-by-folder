// Starter for Challenge 1 (Section 1.10.11): four narrowing bugs. Each compiles
// without a single error and each gives a wrong answer for some input.
// This module only exports; bugs-demo.mts prints.

// Bug 1: a truthiness check on a number (Section 1.4.3).
export function describeStock(stock: number | undefined): string {
  if (!stock) return "unknown";
  return stock > 0 ? "in stock" : "out of stock";
}

// Bug 2: typeof reports "object" for null and for arrays (Section 1.10.4).
export function isPlainObject(value: unknown): boolean {
  return typeof value === "object";
}

// Bug 3: `in` narrows only by a key that tells the members apart (Section 1.10.4).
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
  if ("reference" in payment) return `bank transfer ${payment.reference}`;
  return `card ending ${payment.last4}`;
}

// Bug 4: Array.isArray gives any[], so the elements are not checked (Section 1.10.6).
export function totalOf(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + item, 0);
  }
  return 0;
}
