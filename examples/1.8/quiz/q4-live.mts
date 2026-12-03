// file: examples/1.8/quiz/q4-live.mts
import first, { visit, visits } from "./q4-counter.mts";
import * as counter from "./q4-counter.mts";

console.log(visits, first, counter.visits);
visit();
visit();
console.log(visits, first, counter.visits, counter.default);
