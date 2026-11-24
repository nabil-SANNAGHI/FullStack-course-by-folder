// file: acme-orders/web/src/cart/Cart.tsx
import { useRef } from "react";
import type { RefCallback } from "react";
import { flushSync } from "react-dom";
import { usePlaceOrder } from "../api/queries.ts";
import type { Product } from "../catalog/ProductCard.tsx";
import { ProductList } from "../catalog/ProductList.tsx";
import { useLocalStorageState } from "../hooks/useLocalStorageState.ts";
import { useFormatMoney, useTenant } from "../tenant/TenantContext.tsx";
import { CartLines } from "./CartLines.tsx";
import { cartReducer, cartTotals, initialCart, isCartState } from "./cartReducer.ts";
import type { CartAction } from "./cartReducer.ts";

type CartProps = {
  taxRateBps: number; // 825 basis points = 8.25%, for the preview; the server decides
};

// The closest common parent of the catalog and the cart lines, so the cart state
// lives here and both children get values down and callbacks up.
export function Cart({ taxRateBps }: CartProps) {
  const tenant = useTenant(); // each tenant's staff get their own saved cart
  const formatMoney = useFormatMoney();
  // One key per tenant, with a version: a new cart shape would move to :v2.
  const [cart, setCart] = useLocalStorageState(
    `acme-orders:cart:${tenant.id}:v1`,
    initialCart,
    isCartState,
  );
  // The reducer stays the pure core: every change is still an action.
  const dispatch = (action: CartAction) =>
    setCart((current) => cartReducer(current, action));
  const totals = cartTotals(cart.lines, taxRateBps); // derived during render
  const placeOrder = usePlaceOrder();

  // Quantity inputs by product id, kept up to date by ref callbacks (Section 2.4.4).
  const quantityInputs = useRef(new Map<string, HTMLInputElement>());
  const quantityRef = (productId: string): RefCallback<HTMLInputElement> => (node) => {
    if (node !== null) quantityInputs.current.set(productId, node);
    return () => {
      quantityInputs.current.delete(productId);
    };
  };

  function add(product: Product) {
    flushSync(() => dispatch({ type: "added", product })); // the line's input exists now
    quantityInputs.current.get(product.id)?.focus();
  }

  function place() {
    if (totals === null) return;
    const lines = cart.lines.map(({ productId, quantity }) => ({ productId, quantity }));
    placeOrder.mutate(
      { lines, estimatedTotal: totals.total },
      { onSuccess: () => dispatch({ type: "cleared" }) }, // only once the server agrees
    );
  }

  return (
    <>
      <ProductList onAdd={add} />
      <section className="cart" aria-label="Cart">
        <CartLines
          lines={cart.lines}
          onQuantityChange={(productId, quantity) =>
            dispatch({ type: "quantityChanged", productId, quantity })
          }
          onRemove={(productId) => dispatch({ type: "removed", productId })}
          quantityRef={quantityRef}
        />
        {totals !== null && (
          <dl className="totals">
            <dt>Subtotal</dt>
            <dd className="subtotal">{formatMoney(totals.subtotal)}</dd>
            <dt>Tax</dt>
            <dd className="tax">{formatMoney(totals.tax)}</dd>
            <dt>Total</dt>
            <dd className="total">{formatMoney(totals.total)}</dd>
          </dl>
        )}
        {totals !== null && (
          // Disabled while pending: a second click would place a second order.
          <button type="button" onClick={place} disabled={placeOrder.isPending}>
            Place order
          </button>
        )}
        {placeOrder.isError && (
          <p role="alert">Could not place the order: {placeOrder.error.message}</p>
        )}
      </section>
    </>
  );
}
