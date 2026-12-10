// file: examples/1.12/solutions/ex-parse-dont-validate/order-demo.mts
import { shipInput } from "./order.mts";

console.log(shipInput({ id: "A-1", quantity: 2 }));
console.log(shipInput({ id: "A-1", quantity: "2" }));
