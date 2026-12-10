// file: examples/1.10/clinic-object-entries.mts
const prices = { MUG: 1200, PEN: 150 };

for (const [sku, priceMinor] of Object.entries(prices)) {
  console.log(sku, priceMinor);
}
