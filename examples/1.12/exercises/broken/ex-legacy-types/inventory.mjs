// file: examples/1.12/exercises/broken/ex-legacy-types/inventory.mjs
// Plain JavaScript with no declaration file (Section 1.12.11, Guided 2).
const stock = new Map([
  ["MUG-1", 5],
  ["PEN-2", 0],
]);

export function stockOf(sku) {
  return stock.get(sku);
}

export function isSku(text) {
  return typeof text === "string" && /^[A-Z]{3}-\d$/.test(text);
}

export function assertSku(text) {
  if (!isSku(text)) throw new TypeError(`not a sku: ${String(text)}`);
}

export function reserve(sku, quantity) {
  const have = stock.get(sku);
  if (have === undefined) throw new RangeError(`unknown sku ${sku}`);
  if (quantity > have) throw new RangeError(`only ${have} of ${sku}`);
  stock.set(sku, have - quantity);
}
