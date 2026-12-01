// file: examples/1.1/shadowed-rate.mts
let vatBps = 2000; // module scope: the current VAT rate in basis points

function setVatBps(next: number): void {
  vatBps = next;
}

// The parameter's default once copied the old rate; the parameter now shadows vatBps.
function priceWithVat(netMinor: number, vatBps = 2000): number {
  return netMinor + (netMinor * vatBps) / 10_000;
}

console.log("before:", priceWithVat(10_000));
setVatBps(2100);
console.log("after:", priceWithVat(10_000), "module rate:", vatBps);
