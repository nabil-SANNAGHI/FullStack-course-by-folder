// file: examples/1.8/quiz/q7-dynamic.mts
import * as early from "./q7-tax.mts";

console.log("main: body starts");
const first = await import("./q7-tax.mts");
const second = await import("./q7-tax.mts");
console.log(first === second, first === early);
console.log(`rate: ${second.rateBps} bps`);
