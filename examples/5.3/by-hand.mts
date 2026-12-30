// file: examples/5.3/by-hand.mts
// The root by hand (Section 5.2.7): you write the dependency order and each `new`.
import { Billing, built, Clock, Ledger, Orders, Prices } from "./toy/parts.mts";

const clock = new Clock();
const prices = new Prices();
const ledger = new Ledger(clock);
const billing = new Billing(prices, ledger);
const orders = new Orders(billing, ledger);
console.log("built:", built.join(" "));
console.log("one ledger:", orders.ledger === billing.ledger);
