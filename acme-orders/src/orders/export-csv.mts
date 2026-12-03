// file: acme-orders/src/orders/export-csv.mts
// Orders as CSV (comma-separated values) for the finance team's spreadsheets. Loaded
// on first use by exportOrdersCsv in src/index.mts, so most runs never load it.
import type { Order } from "./order.mts";

const HEADER = ["id", "tenant", "status", "currency", "subtotal_minor"];

// RFC 4180 (the CSV standard): a field with a comma, a double quote or a line break
// (\r or \n) goes in double quotes, and each quote inside it is doubled.
function field(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// One header line, one line per order, each ending in "\n". RFC 4180 ends lines with
// "\r\n"; spreadsheets read both.
export function ordersToCsv(orders: readonly Order[]): string {
  const rows = orders.map((order) =>
    [order.id, order.tenantId, order.status, order.currency, order.subtotalMinor]
      .map(field)
      .join(","),
  );
  return [HEADER.join(","), ...rows].map((line) => `${line}\n`).join("");
}
