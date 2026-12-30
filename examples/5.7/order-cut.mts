// file: examples/5.7/order-cut.mts
// A cut copy of what the order feature needs from acme-orders (the real SupplierOrder
// is a Zod type, Section 1.12.8): the shape, a stub tenant and a three-line factory.
// The stub tenant is a fixture, not an identity check.
export interface SupplierOrder {
  readonly ref: string;
  readonly tenantId: string;
  readonly currency: string;
  readonly lines: readonly { sku: string; quantity: number; unitPrice: string }[];
}

export const tenantOf = (): string => "acme";

export const makeOrder = (ref: string): SupplierOrder => ({
  ref,
  tenantId: "acme",
  currency: "EUR",
  lines: [{ sku: "A-1", quantity: 2, unitPrice: "9.50" }],
});
