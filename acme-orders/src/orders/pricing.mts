// file: acme-orders/src/orders/pricing.mts
// Pricing rules as pure functions. createPricer, at the end, is the only function that
// reads the clock or logs, through the deps it is given. Amounts are integer minor
// units; quotes are Money in the policy's currency (Section 1.4.5). A promotion takes
// a fixed amount off, then a percentage rounded half to even.
import type { Sku } from "../domain/ids.mts";
import { BASIS_POINTS_PER_UNIT, money, roundHalfEven } from "../domain/money.mts";
import type { Money } from "../domain/money.mts";
import { pipe } from "#lib/pipe.mts";
import type { Step } from "#lib/pipe.mts";

// A step takes an amount in integer minor units and returns a new amount.
export type AmountStep = Step<number>;

export interface PricedLine {
  readonly sku: Sku;
  readonly quantity: number; // a non-negative integer
  readonly unitPriceMinor: number; // a non-negative integer
}

export interface Promotion {
  readonly code: string; // "SAVE5"
  readonly minSubtotalMinor: number; // the subtotal must reach this
  readonly amountOffMinor: number;
  readonly percentOffBps: number; // 1000 = 10% off, rounded half to even; 0 for none
  readonly startsAtMs: number; // inclusive; milliseconds since 1970-01-01 UTC
  readonly endsAtMs: number; // exclusive
}

export interface PricingPolicy {
  readonly currency: string; // ISO 4217 code of every amount in the policy
  readonly promotions: readonly Promotion[]; // applied in this order
  readonly shippingMinor: number;
  readonly freeShippingFromMinor: number; // compared with the discounted amount
}

export interface Quote {
  readonly subtotal: Money;
  readonly total: Money;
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

// Takes rateBps basis points off, rounded half to even: 10% of 1005 is 100.5 -> 100.
export function percentOff(rateBps: number): AmountStep {
  if (!Number.isSafeInteger(rateBps) || rateBps < 0 || rateBps > BASIS_POINTS_PER_UNIT) {
    throw new RangeError(`percentOffBps must be 0-10000, got ${rateBps}`);
  }
  return (amountMinor) =>
    amountMinor - roundHalfEven(amountMinor * rateBps, BASIS_POINTS_PER_UNIT);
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
    // flatMap maps each promotion to an array of steps and joins the arrays;
    // minimum 0: eligibility was already decided on the subtotal above
    ...eligible.flatMap((promo) => [
      amountOff(promo.amountOffMinor)(0),
      percentOff(promo.percentOffBps),
    ]),
    shipping(policy.shippingMinor, policy.freeShippingFromMinor),
  );
  return {
    subtotal: money(subtotalMinor, policy.currency),
    total: money(total(subtotalMinor), policy.currency),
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
    const total = quote.total.amountMinor;
    deps.log(`priced ${lines.length} line(s): total ${total} [${codes}]`);
    return quote;
  };
}
