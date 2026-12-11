// file: examples/3.6/clinic-app/app/silent/actions.ts
"use server";
import { updateTag } from "next/cache";
import { store } from "../store";

export async function raiseBroken(): Promise<void> {
  store.price += 100;
}

export async function raiseFixed(): Promise<void> {
  store.price += 100;
  updateTag("price");
}
