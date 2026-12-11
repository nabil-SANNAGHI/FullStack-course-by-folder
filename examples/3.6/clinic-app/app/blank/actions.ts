// file: examples/3.6/clinic-app/app/blank/actions.ts
"use server";
import { redirect } from "next/navigation";
import { store } from "../store";

export async function saveStay(): Promise<void> {
  store.orders.push(`o-${store.orders.length + 1}`);
}

export async function saveRedirect(): Promise<void> {
  store.orders.push(`o-${store.orders.length + 1}`);
  redirect("/blank/done");
}
