// file: examples/1.2/pure-vs-impure.mts
// Amounts are integer minor units (cents), Section 1.2.2.
function addShipping(totalMinor: number, feeMinor: number): number {
  return totalMinor + feeMinor; // reads only its parameters
}

let shippingMinor = 499; // module-level binding: a hidden input below

function addShippingImpure(totalMinor: number): number {
  console.log("  log: pricing", totalMinor); // side effect: logging
  return totalMinor + shippingMinor; // hidden input: not a parameter
}

console.log("pure:", addShipping(5000, 499));
console.log("impure:", addShippingImpure(5000));
shippingMinor = 0; // another part of the program changes the binding
console.log("pure:", addShipping(5000, 499));
console.log("impure:", addShippingImpure(5000));
