// file: acme-orders/web/src/orders/demoOrders.ts
import type { Order } from "./OrderTable.tsx";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const jpy = (amountMinor: number) => ({ amountMinor, currency: "JPY" });

// Static demo orders by tenant id. Chapter 2.6 replaces them with a query to the API.
export const demoOrders: Readonly<Record<string, readonly Order[]>> = {
  "acme-demo": [
    { id: "A-1001", customer: "Bayside Cafe", placedAt: "2026-11-18", status: "shipped",
      total: usd(12_450) },
    { id: "A-1002", customer: "Alder Books", placedAt: "2026-11-20", status: "paid",
      total: usd(3_998) },
    { id: "A-1003", customer: "Cobalt Gym", placedAt: "2026-11-19", status: "pending",
      total: usd(48_000) },
  ],
  "acme-jp": [
    { id: "J-2001", customer: "Hikari Bakery", placedAt: "2026-11-21", status: "paid",
      total: jpy(15_800) },
    { id: "J-2002", customer: "Aozora Hotel", placedAt: "2026-11-17", status: "shipped",
      total: jpy(214_500) },
  ],
};
