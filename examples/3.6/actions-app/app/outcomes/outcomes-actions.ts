// file: examples/3.6/actions-app/app/outcomes/outcomes-actions.ts
"use server";

import { notFound, redirect } from "next/navigation";
import { getSession } from "../authz/session";
import { saveOrder } from "./store";

export type PlaceState =
  | { status: "idle" }
  | { status: "rejected"; message: string };

export type RefuseState =
  | { status: "idle" }
  | { status: "refused"; reason: string };

function skuOf(formData: FormData): string {
  return String(formData.get("sku") ?? "").trim();
}

// Right: the try block holds only the write; redirect() runs after it.
export async function placeOrder(
  _previous: PlaceState,
  formData: FormData,
): Promise<PlaceState> {
  const sku = skuOf(formData);
  if (sku === "") return { status: "rejected", message: "SKU is required" };
  let id: string;
  try {
    id = saveOrder(sku).id;
  } catch {
    return { status: "rejected", message: "Could not save the order" };
  }
  console.log(`placeOrder: saved ${id}`);
  redirect(`/outcomes/orders/${id}`);
}

// Wrong: redirect() throws inside the try, so the catch block answers instead.
export async function placeTrapped(
  _previous: PlaceState,
  formData: FormData,
): Promise<PlaceState> {
  try {
    const id = saveOrder(skuOf(formData)).id;
    console.log(`placeTrapped: saved ${id}`);
    redirect(`/outcomes/orders/${id}`);
  } catch {
    console.log("placeTrapped: catch block ran");
    return { status: "rejected", message: "Could not save the order" };
  }
}

// An expected refusal returned as a value: HTTP 200 and a typed result.
export async function refuseTyped(
  _previous: RefuseState,
  _formData: FormData,
): Promise<RefuseState> {
  if ((await getSession()) === null) {
    console.log("refuseTyped: refused, no session");
    return { status: "refused", reason: "Sign in first" };
  }
  return { status: "idle" };
}

// The same refusal thrown, like cancelChecked in Section 3.6.7.
export async function refuseThrown(_formData: FormData): Promise<void> {
  if ((await getSession()) === null) {
    console.log("refuseThrown: refused, no session");
    throw new Error("Unauthorized");
  }
}

export async function placePlain(formData: FormData): Promise<void> {
  const id = saveOrder(skuOf(formData)).id;
  console.log(`placePlain: saved ${id}`);
  redirect(`/outcomes/orders/${id}`);
}

export async function openMissing(_formData: FormData): Promise<void> {
  console.log("openMissing: calling notFound()");
  notFound();
}

// Wrong: notFound() throws inside the try, so the catch block answers instead.
export async function openTrapped(_formData: FormData): Promise<void> {
  try {
    console.log("openTrapped: calling notFound()");
    notFound();
  } catch {
    console.log("openTrapped: catch block ran");
  }
}

export async function boom(_formData: FormData): Promise<void> {
  console.log("boom: throwing");
  throw new Error("database connection lost");
}
