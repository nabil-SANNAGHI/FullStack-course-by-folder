// file: examples/1.8/exercises/ex-lazy-invoice/main.mts
import { loadLog } from "./load-log.mts";
import { renderInvoice } from "./invoices.mts";

console.log("before any invoice:", loadLog);
console.log(renderInvoice({ id: "A-1001", totalCents: 4250 }));
console.log("after one invoice: ", loadLog);
