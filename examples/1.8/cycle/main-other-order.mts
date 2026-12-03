// file: examples/1.8/cycle/main-other-order.mts
import "./pricing.mts"; // pricing first: orders runs before it
import { describeOrder } from "./orders.mts";

console.log(describeOrder(4250));
