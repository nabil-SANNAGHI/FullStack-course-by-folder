// file: examples/1.12/exercises/ex-parse-dont-validate/order-demo.mts
import { shipIfValid } from "./order.mts";

console.log(shipIfValid({ id: "A-1", quantity: 2 }));
console.log(shipIfValid({ id: "A-1", quantity: "2" }));
