// file: examples/1.12/broken/no-declaration/rates.mjs
// The same JavaScript as examples/1.12/legacy/rates.mjs, with no declaration file.
const RATES = { DE: 1900, FR: 2000, US: 0 };

export function rateBps(region) {
  return RATES[region];
}
