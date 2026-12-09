// file: examples/1.11/broken/pick-missing.mts
type Order = { id: string; tenantId: string };

export type Summary = Pick<Order, "id" | "total">;
