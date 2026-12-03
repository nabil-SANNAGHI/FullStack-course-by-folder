// file: examples/1.8/solutions/ex-lazy-invoice/pdf-invoice.mts
// Stands in for a large PDF module that most requests never need.
import { loadLog } from "./load-log.mts";

loadLog.push("invoice module loaded");

export interface InvoiceOrder {
  readonly id: string;
  readonly totalCents: number;
}

export function renderPdf(order: InvoiceOrder): string {
  const units = Math.trunc(order.totalCents / 100);
  const rest = String(order.totalCents % 100).padStart(2, "0");
  return `PDF invoice ${order.id}: ${units}.${rest} EUR`;
}
