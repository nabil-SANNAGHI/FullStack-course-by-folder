// file: acme-orders/web/src/cart/Cart.tsx
import { useRef } from "react";
import type { RefCallback } from "react";
import { flushSync } from "react-dom";
import type { Product } from "../catalog/ProductCard.tsx";
import { ProductList } from "../catalog/ProductList.tsx";
import { formatMoney } from "../domain/money.ts";
import { useLocalStorageState } from "../hooks/useLocalStorageState.ts";
import { CartLines } from "./CartLines.tsx";
import { cartReducer, cartTotals, initialCart, isCartState } from "./cartReducer.ts";
import type { CartAction } from "./cartReducer.ts";

type CartProps = {
  tenantId: string; // each tenant's staff get their own saved cart
  products: readonly Product[];
  locale: string;
  taxRateBps: number; // 825 basis points = 8.25%
};

// The closest common parent of the catalog and the cart lines, so the cart state
// lives here and both children get values down and callbacks up.
export function Cart({ tenantId, products, locale, taxRateBps }: CartProps) {
  // One key per tenant, with a version: a new cart shape would move to :v2.
  const [cart, setCart] = useLocalStorageState(
    `acme-orders:cart:${tenantId}:v1`,
    initialCart,
    isCartState,
  );
  // The reducer stays the pure core: every change is still an action.
  const dispatch = (action: CartAction) =>
    setCart((current) => cartReducer(current, action));
  const totals = cartTotals(cart.lines, taxRateBps); // derived during render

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

  return (
    <>
      <ProductList products={products} locale={locale} onAdd={add} />
      <section className="cart" aria-label="Cart">
        <CartLines
          lines={cart.lines}
          locale={locale}
          onQuantityChange={(productId, quantity) =>
            dispatch({ type: "quantityChanged", productId, quantity })
          }
          onRemove={(productId) => dispatch({ type: "removed", productId })}
          quantityRef={quantityRef}
        />
        {totals !== null && (
          <dl className="totals">
            <dt>Subtotal</dt>
            <dd className="subtotal">{formatMoney(totals.subtotal, locale)}</dd>
            <dt>Tax</dt>
            <dd className="tax">{formatMoney(totals.tax, locale)}</dd>
            <dt>Total</dt>
            <dd className="total">{formatMoney(totals.total, locale)}</dd>
          </dl>
        )}
      </section>
    </>
  );
}
