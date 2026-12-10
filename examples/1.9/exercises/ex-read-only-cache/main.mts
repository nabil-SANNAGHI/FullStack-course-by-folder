// file: examples/1.9/exercises/ex-read-only-cache/main.mts
// Shows the bug: two reads of the same nested object give two different proxies.
import { readOnlyHandler } from "./read-only-view.mts";

interface OrderView {
  readonly id: string;
  readonly lines: readonly { readonly sku: string; readonly quantity: number }[];
}

const order: OrderView = { id: "A-1001", lines: [{ sku: "PEN", quantity: 2 }] };
// the type argument tells TypeScript what the proxy looks like (Section 1.11.3)
const view = new Proxy<OrderView>(order, readOnlyHandler);
console.log("view.lines === view.lines:", view.lines === view.lines);
