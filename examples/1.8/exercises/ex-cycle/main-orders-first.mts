// file: examples/1.8/exercises/ex-cycle/main-orders-first.mts
// The same modules, entered through orders.mts: this order happens to work.
import { describeOrder } from "./orders.mts";
import { describeCustomer } from "./customers.mts";

console.log(describeOrder("A-1001", 4250));
console.log(describeCustomer("Ada"));
