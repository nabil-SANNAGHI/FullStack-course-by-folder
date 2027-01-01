// file: examples/5.3/toy-swap.mts
// The test seam: register a fixed clock under the Clock token; nothing else changes.
import { Container } from "./toy/container.mts";
import { Billing, Clock, Ledger, Orders, Prices } from "./toy/parts.mts";

class FixedClock {
  now(): number {
    return 1000;
  }
}

const container = new Container();
container.register(Clock, FixedClock);
container.register(Prices, Prices);
container.register(Ledger, Ledger);
container.register(Billing, Billing);
container.register(Orders, Orders);
console.log(container.resolve(Orders).place(3));
