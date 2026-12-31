// file: examples/5.8/order-cut.mts
// A cut copy of what the job examples need from acme-orders (the real SupplierOrder is
// a Zod type, Section 1.12.8): the shape, and a factory for one order of two units.
export interface SupplierOrder {
  readonly ref: string;
  readonly tenantId: string;
  readonly currency: string;
  readonly lines: readonly { sku: string; quantity: number; unitPrice: string }[];
}

export const makeOrder = (ref: string): SupplierOrder => ({
  ref,
  tenantId: "acme",
  currency: "EUR",
  lines: [{ sku: "A-1", quantity: 2, unitPrice: "9.50" }],
});
