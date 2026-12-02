// file: examples/1.7/ignored-result.mts
import { ValidationError } from "./app-error.mts";

interface Order {
  readonly ref: string;
  status: "paid" | "cancelled" | "shipped";
}

type ShipResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: ValidationError };

function markShipped(order: Order): ShipResult {
  if (order.status !== "paid") {
    const message = `${order.ref} is ${order.status}, not paid`;
    return { ok: false, error: new ValidationError(message) };
  }
  order.status = "shipped";
  return { ok: true };
}

function freshOrders(): Order[] {
  return [
    { ref: "A-1001", status: "paid" },
    { ref: "A-1002", status: "cancelled" },
  ];
}

function shipAllBroken(orders: readonly Order[]): number {
  let shipped = 0;
  for (const order of orders) {
    markShipped(order); // bug: the Result is dropped; tsc says nothing
    shipped += 1;
  }
  return shipped;
}

function shipAllFixed(orders: readonly Order[]): number {
  let shipped = 0;
  for (const order of orders) {
    const result = markShipped(order);
    if (result.ok) shipped += 1;
    else console.log(`fixed: not shipped: ${String(result.error)}`);
  }
  return shipped;
}

console.log(`broken: shipped: ${shipAllBroken(freshOrders())}`);
console.log(`fixed: shipped: ${shipAllFixed(freshOrders())}`);
