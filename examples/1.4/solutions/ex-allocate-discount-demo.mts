// file: examples/1.4/solutions/ex-allocate-discount-demo.mts
import { allocate, lineDiscounts, roundHalfEven } from "./ex-allocate-discount.mts";

const sum = (values: readonly number[]): number => values.reduce((a, v) => a + v, 0);
const lines = [1995, 1995, 1250]; // line totals in cents
const rateBps = 1000; // 10% in basis points

const shares = lineDiscounts(lines, rateBps);
console.log("order discount", roundHalfEven(sum(lines) * rateBps, 10_000));
console.log("line discounts", shares, "sum", sum(shares));
console.log("refund", allocate(-524, lines));
