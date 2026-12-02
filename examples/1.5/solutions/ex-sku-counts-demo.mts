// file: examples/1.5/solutions/ex-sku-counts-demo.mts
// The starter's scans, counted with the fixed countSkus
import { countSkus, skusByCount } from "./ex-sku-counts.mts";

const scanned = ["MUG", "constructor", "MUG", "__proto__"];
console.log(countSkus(scanned));
console.log(skusByCount(scanned));
