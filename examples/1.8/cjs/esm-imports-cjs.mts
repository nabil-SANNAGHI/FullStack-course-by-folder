// file: examples/1.8/cjs/esm-imports-cjs.mts
// An ES module importing CommonJS: the default import is module.exports.
import priceList from "./price-list.cts";
import * as namespace from "./price-list.cts";

// tsc does not read module.exports in a .cts file and types it as an empty module,
// so go through unknown and check (real types: declaration files, Section 1.12.5).
const loaded: unknown = priceList;
if (typeof loaded === "object" && loaded !== null && "priceOf" in loaded) {
  if (typeof loaded.priceOf === "function") console.log("TEE:", loaded.priceOf("TEE"));
}
console.log(Object.keys(namespace));
