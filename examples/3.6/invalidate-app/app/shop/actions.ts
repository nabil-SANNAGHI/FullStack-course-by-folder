// file: examples/3.6/invalidate-app/app/shop/actions.ts
"use server";

import { refresh, revalidatePath, revalidateTag, updateTag } from "next/cache";
import { db } from "../store";

function write(): void {
  db.price += 1;
}

export async function writeOnly(): Promise<void> {
  write();
}

export async function writeUpdateTag(): Promise<void> {
  write();
  updateTag("price");
}

export async function writeRevalidateTag(): Promise<void> {
  write();
  revalidateTag("price", "max");
}

export async function writeRevalidatePath(): Promise<void> {
  write();
  revalidatePath("/shop");
}

export async function writeRefresh(): Promise<void> {
  write();
  refresh();
}
