// file: examples/3.6/actions-app/app/authz/authz-actions.ts
"use server";

import { orders } from "./store";
import { getSession } from "./session";

// Unsafe: trusts the order id it is given and never asks who the caller is.
export async function cancelUnchecked(
  orderId: string,
  _formData: FormData,
): Promise<void> {
  const order = orders.find((o) => o.id === orderId);
  if (order === undefined) throw new Error("not found");
  order.status = "cancelled";
  console.log(`cancelUnchecked: ${order.id} (${order.owner}) cancelled`);
}

// Safe: the caller comes from the session cookie, the record from the store.
export async function cancelChecked(
  orderId: string,
  _formData: FormData,
): Promise<void> {
  const session = await getSession();
  if (session === null) {
    console.log("cancelChecked: refused, no session");
    throw new Error("Unauthorized");
  }
  const order = orders.find((o) => o.id === orderId);
  if (order === undefined || order.tenant !== session.tenant) {
    console.log(`cancelChecked: refused, ${session.user} cannot see ${orderId}`);
    throw new Error("Not found");
  }
  if (order.owner !== session.user) {
    console.log(`cancelChecked: refused, ${session.user} does not own ${orderId}`);
    throw new Error("Forbidden");
  }
  order.status = "cancelled";
  console.log(`cancelChecked: ${order.id} cancelled by ${session.user}`);
}
