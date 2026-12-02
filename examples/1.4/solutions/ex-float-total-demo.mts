// file: examples/1.4/solutions/ex-float-total-demo.mts
import { checkoutTotals } from "./ex-float-total.mts";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (cents: number): string => usd.format(cents / 100); // display only

const totals = checkoutTotals(["24.95", "24.95", "0.10"]);
console.log(`subtotal ${money(totals.subtotal)} tax ${money(totals.tax)}`);
console.log(`total ${money(totals.total)}`);
