// file: examples/1.2/partial.mts
// An ordinary three-parameter function: not curried.
function shippingFee(
  feeMinor: number,
  freeFromMinor: number,
  amountMinor: number,
): number {
  return amountMinor >= freeFromMinor ? amountMinor : amountMinor + feeMinor;
}

// Partial application with bind: shippingFee does not use this, so null is fine.
const viaBind = shippingFee.bind(null, 499, 7500);
// Partial application with a closure (Section 1.1.5).
const viaArrow = (amountMinor: number) => shippingFee(499, 7500, amountMinor);

console.log("bind:", viaBind(6000), viaBind(8000), "length", viaBind.length);
console.log("arrow:", viaArrow(6000), viaArrow(8000), "length", viaArrow.length);
