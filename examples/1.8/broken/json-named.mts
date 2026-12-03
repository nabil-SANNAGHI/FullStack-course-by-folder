// file: examples/1.8/broken/json-named.mts
// Mistake: a named import from JSON; a JSON module has only a default export.
import { EUR } from "../tax-rates.json" with { type: "json" };

console.log(EUR);
