// file: examples/1.1/stale-vat.mts
let config = { vatBps: 2000 }; // VAT in basis points: 2000 = 20%

const vatBps = config.vatBps; // copied once, at startup
const staleVat = (netMinor: number): number => (netMinor * vatBps) / 10_000;
const liveVat = (netMinor: number): number => (netMinor * config.vatBps) / 10_000;

console.log("startup:", staleVat(10_000), liveVat(10_000));
config = { vatBps: 2100 }; // the finance team changes the rate
console.log("changed:", staleVat(10_000), liveVat(10_000));
