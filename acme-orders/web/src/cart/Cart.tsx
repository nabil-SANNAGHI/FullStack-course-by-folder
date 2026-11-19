// file: acme-orders/web/src/cart/Cart.tsx
import { useReducer } from "react";
import type { Product } from "../catalog/ProductCard.tsx";
import { ProductList } from "../catalog/ProductList.tsx";
import { formatMoney } from "../domain/money.ts";
import { CartLines } from "./CartLines.tsx";
import { cartReducer, cartTotals, initialCart } from "./cartReducer.ts";

type CartProps = {
  products: readonly Product[];
  locale: string;
  taxRateBps: number; // 825 basis points = 8.25%
};

// The closest common parent of the catalog and the cart lines, so the cart state
// lives here and both children get values down and callbacks up.
export function Cart({ products, locale, taxRateBps }: CartProps) {
  const [cart, dispatch] = useReducer(cartReducer, initialCart);
  const totals = cartTotals(cart.lines, taxRateBps); // derived during render
  return (
    <>
      <ProductList
        products={products}
        locale={locale}
        onAdd={(product) => dispatch({ type: "added", product })}
      />
      <section className="cart" aria-label="Cart">
        <CartLines
          lines={cart.lines}
          locale={locale}
          onQuantityChange={(productId, quantity) =>
            dispatch({ type: "quantityChanged", productId, quantity })
          }
          onRemove={(productId) => dispatch({ type: "removed", productId })}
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
