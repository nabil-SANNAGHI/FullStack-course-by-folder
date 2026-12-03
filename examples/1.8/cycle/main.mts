// file: examples/1.8/cycle/main.mts
import { describeOrder } from "./orders.mts"; // orders first: pricing runs before it

console.log(describeOrder(4250));
