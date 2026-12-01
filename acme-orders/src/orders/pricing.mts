// file: acme-orders/src/orders/pricing.mts
// Pricing rules as pure functions. createPricer, at the end, is the only function that
// reads the clock or logs, through the deps it is given. Amounts are integer minor
// units such as cents (Section 1.2.2; Chapter 1.4). Fixed-amount discounts only.
import { pipe } from "../lib/pipe.mts";
import type { AmountStep } from "../lib/pipe.mts";

export interface PricedLine {
  readonly sku: string;
  readonly quantity: number; // a non-negative integer
  readonly unitPriceMinor: number; // a non-negative integer
}

export interface Promotion {
  readonly code: string; // "SAVE5"
  readonly minSubtotalMinor: number; // the subtotal must reach this
  readonly amountOffMinor: number;
  readonly startsAtMs: number; // inclusive; milliseconds since 1970-01-01 UTC
  readonly endsAtMs: number; // exclusive
}

export interface PricingPolicy {
  readonly promotions: readonly Promotion[]; // applied in this order
  readonly shippingMinor: number;
  readonly freeShippingFromMinor: number; // compared with the discounted amount
}

export interface Quote {
  readonly subtotalMinor: number;
  readonly totalMinor: number;
  readonly applied: readonly string[]; // codes of the promotions applied, in order
}

function checkAmount(label: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer, got ${value}`);
  }
}

export function subtotalOf(lines: readonly PricedLine[]): number {
  return lines.reduce((sum, line) => {
    checkAmount(`quantity of ${line.sku}`, line.quantity);
    checkAmount(`unit price of ${line.sku}`, line.unitPriceMinor);
    return sum + line.quantity * line.unitPriceMinor;
  }, 0);
}

// Curried (Section 1.2.6): amountOff(offMinor)(minMinor)(amountMinor). Never below 0.
export function amountOff(offMinor: number): (minMinor: number) => AmountStep {
  return (minMinor) => (amountMinor) =>
    amountMinor >= minMinor ? Math.max(0, amountMinor - offMinor) : amountMinor;
}

// Adds the fee unless the amount reaches the free-shipping threshold.
export function shipping(feeMinor: number, freeFromMinor: number): AmountStep {
  return (amountMinor) =>
    amountMinor >= freeFromMinor ? amountMinor : amountMinor + feeMinor;
}

export function isActive(promotion: Promotion, nowMs: number): boolean {
  return promotion.startsAtMs <= nowMs && nowMs < promotion.endsAtMs;
}

// Pure: the time arrives as an argument. Policy: minimums are judged on the subtotal;
// discounts run first, in policy order, then shipping on the discounted amount.
export function priceOrder(
  lines: readonly PricedLine[],
  policy: PricingPolicy,
  nowMs: number,
): Quote {
  const subtotalMinor = subtotalOf(lines);
  const eligible = policy.promotions.filter(
    (promo) => isActive(promo, nowMs) && subtotalMinor >= promo.minSubtotalMinor,
  );
  const total = pipe(
    // minimum 0: eligibility was already decided on the subtotal above
    ...eligible.map((promo) => amountOff(promo.amountOffMinor)(0)),
    shipping(policy.shippingMinor, policy.freeShippingFromMinor),
  );
  return {
    subtotalMinor,
    totalMinor: total(subtotalMinor),
    applied: eligible.map((promo) => promo.code),
  };
}

export type Pricer = (lines: readonly PricedLine[]) => Quote;

export interface PricerDeps {
  readonly now: () => number; // the current time in milliseconds since 1970-01-01 UTC
  readonly log: (message: string) => void;
}

// The edge: reads the clock once per quote and logs one line.
export function createPricer(policy: PricingPolicy, deps: PricerDeps): Pricer {
  return (lines) => {
    const quote = priceOrder(lines, policy, deps.now());
    const codes = quote.applied.join(","); // join: one string, codes separated by ","
    deps.log(`priced ${lines.length} line(s): total ${quote.totalMinor} [${codes}]`);
    return quote;
  };
}
