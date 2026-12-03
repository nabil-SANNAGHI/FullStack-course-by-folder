// file: examples/1.8/broken/json-no-attr.mts
// Mistake: a JSON import without the attribute (TS1543; ERR_IMPORT_ATTRIBUTE_MISSING).
import rates from "../tax-rates.json";

console.log(rates.EUR);
