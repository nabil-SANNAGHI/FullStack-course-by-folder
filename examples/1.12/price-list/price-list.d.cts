// file: examples/1.12/price-list/price-list.d.cts
// export = is the declaration of module.exports = value.
declare const priceList: { priceOf(sku: "TEE" | "MUG"): number };
export = priceList;
