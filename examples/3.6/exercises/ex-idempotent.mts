// file: examples/3.6/exercises/ex-idempotent.mts
// Starter for the exercise "Independent: place an order once" (Section 3.6.13).
export interface OrderStore {
  orders: string[];
  seen: Set<string>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Bug: every call creates an order. The sleep stands for a database write.
export function createOrderAction(store: OrderStore) {
  return async function orderAction(formData: FormData): Promise<void> {
    void formData;
    await sleep(20);
    store.orders.push(`o-${store.orders.length + 1}`);
  };
}
