// Prints the wrong answers of bugs.mts (Challenge 1, Section 1.10.11).
import { describePayment, describeStock, isPlainObject, totalOf } from "./bugs.mts";

console.log(describeStock(0));
console.log(isPlainObject(null), isPlainObject([]));
console.log(describePayment({ last4: "4242", reference: "R-7" }));
console.log(totalOf(["1", "2"]));
