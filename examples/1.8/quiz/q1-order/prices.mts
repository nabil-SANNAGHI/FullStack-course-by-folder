// file: examples/1.8/quiz/q1-order/prices.mts
import { currency } from "./config.mts";

console.log("prices: evaluating");

export function describeCents(cents: number): string {
  const whole = Math.trunc(cents / 100);
  const rest = String(cents % 100).padStart(2, "0");
  return `${whole}.${rest} ${currency}`;
}
