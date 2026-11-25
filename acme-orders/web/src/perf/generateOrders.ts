// file: acme-orders/web/src/perf/generateOrders.ts
import type { Order } from "../orders/OrderTable.tsx";

const customers = [
  "Bayside Cafe", "Alder Books", "Cobalt Gym", "Driftwood Inn", "Ember Bakery",
  "Fern Florist", "Granite Hardware",
];
const statuses = ["pending", "paid", "shipped"] as const;

type GenerateOptions = { prefix: string; currency: string; startNumber: number };

// Many orders for measuring, the same on every call: no Math.random, no clock, so a
// test sees the same rows in the same order on every run.
export function generateOrders(count: number, options: GenerateOptions): Order[] {
  const { prefix, currency, startNumber } = options;
  return Array.from({ length: count }, (_, i) => {
    const month = String(1 + (Math.floor(i / 28) % 11)).padStart(2, "0"); // Jan-Nov
    const day = String(1 + (i % 28)).padStart(2, "0");
    return {
      id: `${prefix}-${startNumber + i}`,
      customer: customers[i % customers.length] ?? "Unknown",
      placedAt: `2026-${month}-${day}`,
      status: statuses[i % statuses.length] ?? "pending",
      // Integer minor units, spread over 10.00-909.99 by a multiplier coprime to 90,000.
      total: { amountMinor: 1_000 + ((i * 7_919) % 90_000), currency },
    };
  });
}
