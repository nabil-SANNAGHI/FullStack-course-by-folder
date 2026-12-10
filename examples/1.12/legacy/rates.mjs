// file: examples/1.12/legacy/rates.mjs
// Plain JavaScript from an old system: tax rates in basis points (1 bp = 0.01%).
const RATES = { DE: 1900, FR: 2000, US: 0 };

export function rateBps(region) {
  return RATES[region];
}

export function isRegion(text) {
  return Object.hasOwn(RATES, text);
}
