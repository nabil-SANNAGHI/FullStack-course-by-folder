// file: examples/1.4/promo-split.mts
import { allocate, roundHalfEven } from "./money-round.mts";

const sum = (values: readonly number[]): number => values.reduce((a, v) => a + v, 0);
const lines = [336, 336, 333]; // line totals in cents: $10.05 in all
const rateBps = 1000; // basis points, 1/100 of a percent each: 1000 bps is 10%
const subtotal = sum(lines);

// Once per order: 1005 * 1000 / 10_000 is 100.5 cents, an exact tie (_ groups digits)
const discount = roundHalfEven(subtotal * rateBps, 10_000);
const halfUp = Math.floor((subtotal * rateBps + 5_000) / 10_000); // add half, drop rest
console.log(subtotal, discount, halfUp);

// Per line, each rounded alone: 33.6, 33.6 and 33.3 cents
const perLine = lines.map((line) => roundHalfEven(line * rateBps, 10_000));
console.log(perLine, sum(perLine));

// The order's discount split across the lines in proportion to their amounts
const shares = allocate(discount, lines);
console.log(shares, sum(shares));
console.log(allocate(1000, [1, 1, 1]), allocate(-1000, [1, 1, 1])); // $10 sale, refund

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const deUsd = new Intl.NumberFormat("de-DE", { style: "currency", currency: "USD" });
const total = subtotal - discount;
// cents / 100 is exact for display at this size (what-ifs); "~" shows U+00A0
const german = deUsd.format(total / 100).replaceAll("\u00a0", "~");
console.log(usd.format(total / 100), german);
