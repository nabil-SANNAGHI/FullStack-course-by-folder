// file: acme-orders/src/legacy/tax-rates.mjs
// Legacy module, plain JavaScript: it predates the TypeScript migration and nobody
// owns it any more. Rates are basis points (hundredths of a percent); the numbers are
// illustrative. Its types live in tax-rates.d.mts (Section 1.12.5).
const RATES = { "US-CA": 725, "US-NY": 400, DE: 1900, FR: 2000 };

export const REGIONS = Object.keys(RATES);

export function rateBps(region) {
  return RATES[region];
}

export function isRegion(text) {
  return typeof text === "string" && Object.hasOwn(RATES, text);
}

export function assertRegion(text) {
  if (!isRegion(text)) throw new RangeError(`unknown region: ${String(text)}`);
}
