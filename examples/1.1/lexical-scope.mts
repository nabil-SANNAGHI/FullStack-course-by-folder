// file: examples/1.1/lexical-scope.mts
const rate = 2000; // module scope: VAT in basis points (2000 = 20%)

function vatFor(netMinor: number): number {
  // 10_000 is 10000; `_` is a numeric separator that only makes digits easier to read.
  return (netMinor * rate) / 10_000; // the rate visible where vatFor is written
}

function checkoutInOtherCountry(netMinor: number): number {
  const rate = 2500; // a separate binding, visible only inside this function
  console.log("caller's rate:", rate);
  return vatFor(netMinor); // vatFor does not see the caller's rate
}

console.log("direct:", vatFor(10_000));
console.log("from caller:", checkoutInOtherCountry(10_000));
