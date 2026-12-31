// file: acme-orders/api-nest/src/data/order-lines.mts
// What the file and memory adapters do the same way, written once: validate before
// storing, and turn an order into an NDJSON export line.
import { AppError, parseSupplierOrder } from "acme-orders";
import type { SupplierOrder } from "acme-orders";

// An order the domain refuses is INVALID_INPUT, whatever the store is.
export function validated(orders: readonly SupplierOrder[]): SupplierOrder[] {
  return orders.map((order) => {
    const parsed = parseSupplierOrder(order);
    if (!parsed.ok) throw new AppError("INVALID_INPUT", "the order is not valid");
    return parsed.value;
  });
}

export const line = (order: SupplierOrder): string => `${JSON.stringify(order)}\n`;
