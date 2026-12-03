// file: examples/1.8/solutions/ex-lazy-invoice/invoices.mts
// Solution to "Guided: a lazy invoice" (Section 1.8.10).
// import type is erased: it never loads the module (Section 1.8.2).
import type { InvoiceOrder } from "./pdf-invoice.mts";

export async function renderInvoice(order: InvoiceOrder): Promise<string> {
  // The first call loads the module; later calls get it from the module map.
  const { renderPdf } = await import("./pdf-invoice.mts");
  return renderPdf(order);
}
