// file: examples/1.1/module-state.mts
import { nextOrderNumber } from "./module-state-counter.mts";
import { placeGlobexOrder } from "./module-state-reports.mts";

console.log(nextOrderNumber("acme")); // this file imports the counter directly
console.log(placeGlobexOrder()); // the other file imports the same module
console.log(nextOrderNumber("acme"));
