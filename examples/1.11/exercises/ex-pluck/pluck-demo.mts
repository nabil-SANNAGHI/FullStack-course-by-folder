// file: examples/1.11/exercises/ex-pluck/pluck-demo.mts
import { pluck } from "./pluck.mts";

const orders = [
  { id: "A-1", total: 1250 },
  { id: "A-2", total: 400 },
];

console.log(pluck(orders, "id"));
// The typo "totl" compiles and quietly gives undefined for every row.
console.log(pluck(orders, "totl"));
