"use client";

import { useActionState } from "react";
import { addToCartAction } from "../../../../src/shop/actions";
import { initialAddToCartState } from "../../../../src/shop/schema";
import type { Product } from "../../../../src/products/listProducts";
import { SubmitButton } from "../../../../src/ui/SubmitButton";

export function AddToCartForm({ products }: { products: Product[] }) {
  const [state, formAction] = useActionState(addToCartAction, initialAddToCartState);
  const values = state.status === "invalid" ? state.values : { sku: "", quantity: "1" };
  const errors = state.status === "invalid" ? state.errors : {};
  return (
    <form action={formAction}>
      <select name="sku" defaultValue={values.sku} aria-label="Product">
        <option value="">Choose a product</option>
        {products.map((product) => (
          <option key={product.sku} value={product.sku}>
            {product.name}
          </option>
        ))}
      </select>
      <p id="sku-error">{errors.sku?.[0]}</p>
      <input name="quantity" defaultValue={values.quantity} aria-label="Quantity" />
      <p id="quantity-error">{errors.quantity?.[0]}</p>
      <SubmitButton label="Add to cart" />
      <p id="status">
        {state.status === "added" ? `Added ${state.quantity} x ${state.sku}.` : ""}
        {state.status === "refused" ? state.reason : ""}
      </p>
    </form>
  );
}
