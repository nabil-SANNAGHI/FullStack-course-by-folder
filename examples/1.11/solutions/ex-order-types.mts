// file: examples/1.11/solutions/ex-order-types.mts
export type Status = "draft" | "placed" | "shipped";
export type Order = {
  id: string;
  tenantId: string;
  status: Status;
  note?: string;
  lines: { sku: string; quantity: number }[];
};

export type OrderDraft = Omit<Order, "id" | "status">;
export type OrderPatch = Partial<Omit<Order, "id">>;
export type OrderLine = Order["lines"][number];
export type StatusCount = Record<Status, number>;
