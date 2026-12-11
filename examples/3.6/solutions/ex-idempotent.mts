// file: examples/3.6/solutions/ex-idempotent.mts
export interface OrderStore {
  orders: string[];
  seen: Set<string>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createOrderAction(store: OrderStore) {
  return async function orderAction(formData: FormData): Promise<void> {
    const requestId = String(formData.get("requestId") ?? "");
    if (requestId === "") throw new Error("Missing request id");
    // Claim the id before the first await, so two overlapping calls cannot both pass.
    if (store.seen.has(requestId)) return;
    store.seen.add(requestId);
    await sleep(20);
    store.orders.push(`o-${store.orders.length + 1}`);
  };
}
