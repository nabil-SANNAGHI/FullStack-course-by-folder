// file: examples/1.10/broken/object-keys.mts
const prices = { MUG: 1200, PEN: 150 };

for (const key of Object.keys(prices)) {
  console.log(key, prices[key]);
}
