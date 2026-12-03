// file: examples/1.8/solutions/ex-discount-consumer.cts
// A CommonJS caller. process.argv[2] is the first command-line argument, if any.
const target = process.argv[2] ?? "./ex-discount.mts";
const applyDiscount: unknown = require(target); // require returns any: check it
if (typeof applyDiscount !== "function" || !("discountCents" in applyDiscount)) {
  throw new TypeError("expected a function with a discountCents helper");
}
const { discountCents } = applyDiscount;
if (typeof discountCents !== "function") throw new TypeError("no discountCents");

console.log("discount:", discountCents(4250, 10), "to pay:", applyDiscount(4250, 10));
