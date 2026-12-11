// file: examples/3.6/clinic-app/app/double/actions.ts
"use server";
import { delay, store } from "../store";

// Naive: every call creates an order. The delay stands for a database write.
export async function orderNaive(): Promise<void> {
  await delay(400);
  store.orders.push(`o-${store.orders.length + 1}`);
}

// Idempotent: the same request id creates at most one order. The id is claimed
// before the first await, so two overlapping calls cannot both pass the check.
export async function orderOnce(formData: FormData): Promise<void> {
  const requestId = String(formData.get("requestId") ?? "");
  if (requestId === "") throw new Error("Missing request id");
  if (store.seen.has(requestId)) {
    console.log("orderOnce: duplicate request id, ignored");
    return;
  }
  store.seen.set(requestId, "claimed");
  await delay(400);
  store.orders.push(`o-${store.orders.length + 1}`);
}
