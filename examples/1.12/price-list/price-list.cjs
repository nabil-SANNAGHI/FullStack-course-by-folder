// file: examples/1.12/price-list/price-list.cjs
// CommonJS: whatever is assigned to module.exports is what require() returns.
const PRICES = { MUG: 1250, TEE: 2000 };

module.exports = { priceOf: (sku) => PRICES[sku] };
