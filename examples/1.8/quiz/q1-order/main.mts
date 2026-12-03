// file: examples/1.8/quiz/q1-order/main.mts
console.log("main: body starts");

import { describeCents } from "./prices.mts";
import "./audit.mts";
import "./prices.mts"; // the same module a second time

console.log(describeCents(1250));
