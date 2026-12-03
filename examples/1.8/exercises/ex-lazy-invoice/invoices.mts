// file: examples/1.8/exercises/ex-lazy-invoice/invoices.mts
// Starter for the exercise "Guided: a lazy invoice" (Section 1.8.10). Copy this
// folder to examples/1.8/solutions/ex-lazy-invoice/ and change the copy.
import { renderPdf, type InvoiceOrder } from "./pdf-invoice.mts"; // loads at startup

export function renderInvoice(order: InvoiceOrder): string {
  return renderPdf(order);
}
