// file: examples/5.3/toy-container.mts
// The same graph, registered in reverse order: the container finds the build order.
import { Container } from "./toy/container.mts";
import { Billing, built, Clock, Ledger, Orders, Prices } from "./toy/parts.mts";

const container = new Container();
container.register(Orders, Orders);
container.register(Billing, Billing);
container.register(Ledger, Ledger);
container.register(Prices, Prices);
container.register(Clock, Clock);
console.log("built before resolve:", built.length);
const orders = container.resolve(Orders);
console.log("built:", built.join(" "));
console.log("one ledger:", orders.ledger === container.resolve(Billing).ledger);
console.log("built after a second resolve:", built.length);
