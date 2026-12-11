// file: examples/3.6/clinic-app/app/trap/actions.ts
"use server";
import { redirect } from "next/navigation";
import { store } from "../store";

export async function placeTrapped(): Promise<void> {
  try {
    store.orders.push(`o-${store.orders.length + 1}`);
    redirect("/trap/done");
  } catch {
    console.log("placeTrapped: catch block ran");
  }
}

export async function placeFixed(): Promise<void> {
  try {
    store.orders.push(`o-${store.orders.length + 1}`);
  } catch {
    console.log("placeFixed: catch block ran");
    return;
  }
  redirect("/trap/done");
}
