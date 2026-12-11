"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { addProduct } from "../products/listProducts";
import { addLine } from "./cartStore";
import { getCatalog } from "./getCatalog";
import { canPublish, getSession, getTenant } from "./session";
import { publishProductSchema, type PublishState } from "./publishSchema";
import { addToCartSchema, type AddToCartState } from "./schema";

export async function addToCartAction(
  _previous: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  // Authorisation first (Section 3.6.7): the caller comes from cookies, not the form.
  const session = await getSession();
  if (session === null) return { status: "refused", reason: "Sign in first." };
  if (session.tenant !== (await getTenant())) {
    return { status: "refused", reason: "This session belongs to another tenant." };
  }
  const values = {
    sku: String(formData.get("sku") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
  };
  const parsed = addToCartSchema.safeParse(values);
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { status: "invalid", values, errors };
  }
  const { sku, quantity } = parsed.data;
  if (!(await getCatalog()).some((product) => product.sku === sku)) {
    return { status: "invalid", values, errors: { sku: ["Unknown product."] } };
  }
  addLine(session.tenant, session.user, sku, quantity);
  revalidatePath("/catalog");
  return { status: "added", sku, quantity };
}

export async function publishProductAction(
  _previous: PublishState,
  formData: FormData,
): Promise<PublishState> {
  const session = await getSession();
  if (session === null) return { status: "refused", reason: "Sign in first." };
  if (session.tenant !== (await getTenant())) {
    return { status: "refused", reason: "This session belongs to another tenant." };
  }
  if (!canPublish(session)) {
    return { status: "refused", reason: "Only staff can publish products." };
  }
  const values = {
    sku: String(formData.get("sku") ?? ""),
    name: String(formData.get("name") ?? ""),
    price: String(formData.get("price") ?? ""),
  };
  const parsed = publishProductSchema.safeParse(values);
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { status: "invalid", values, errors };
  }
  const { sku, name, price } = parsed.data;
  if (!addProduct({ sku, name, priceCents: price })) {
    return { status: "invalid", values, errors: { sku: ["This SKU exists."] } };
  }
  updateTag("products");
  redirect("/catalog");
}
