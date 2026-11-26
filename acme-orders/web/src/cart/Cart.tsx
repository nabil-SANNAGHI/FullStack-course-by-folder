// file: acme-orders/web/src/cart/Cart.tsx
import { useId, useRef, useState } from "react";
import type { RefCallback } from "react";
import { flushSync } from "react-dom";
import type { Product } from "../catalog/ProductCard.tsx";
import { ProductList } from "../catalog/ProductList.tsx";
import { CheckoutForm } from "../checkout/CheckoutForm.tsx";
import { useCartDispatch, useCartStore } from "../store/CartStoreProvider.tsx";
import { selectLines } from "../store/cartStore.ts";
import { usePreferences } from "../store/preferencesStore.ts";
import { useFormatMoney } from "../tenant/TenantContext.tsx";
import { Button } from "../ui/Button.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { ErrorBoundary } from "../ui/ErrorBoundary.tsx";
import { CartLines } from "./CartLines.tsx";
import { cartTotals } from "./cartReducer.ts";

type CartProps = {
  taxRateBps: number; // 825 basis points = 8.25%, for the preview; the server decides
};

// The cart's state lives in the tenant's store (CartStoreProvider, Section 2.9.7);
// Cart reads the lines and sends actions, and passes values down to its children.
export function Cart({ taxRateBps }: CartProps) {
  const lines = useCartStore(selectLines);
  const dispatch = useCartDispatch();
  const showTaxBreakdown = usePreferences((s) => s.showTaxBreakdown);
  const compactLines = usePreferences((s) => s.compactLines);
  const toggleTaxBreakdown = usePreferences((s) => s.toggleTaxBreakdown);
  const toggleCompactLines = usePreferences((s) => s.toggleCompactLines);
  const formatMoney = useFormatMoney();
  const totals = cartTotals(lines, taxRateBps); // derived during render

  // Quantity inputs by product id, kept up to date by ref callbacks (Section 2.4.4).
  const quantityInputs = useRef(new Map<string, HTMLInputElement>());
  const quantityRef = (productId: string): RefCallback<HTMLInputElement> => (node) => {
    if (node !== null) quantityInputs.current.set(productId, node);
    return () => {
      quantityInputs.current.delete(productId);
    };
  };

  function add(product: Product) {
    // The store notifies React at once; flushSync commits that render before focus().
    flushSync(() => dispatch({ type: "added", product }));
    quantityInputs.current.get(product.id)?.focus();
  }

  // Clearing asks first (Section 2.11.5). "Keep items", the least destructive
  // action, gets the focus when the dialog opens (APG).
  const [confirming, setConfirming] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  function clear() {
    // Commit now: the lines, the opener and the dialog go; then move the focus. The
    // opener is gone, so the dialog cannot return focus to it: the heading takes it.
    flushSync(() => {
      setConfirming(false);
      dispatch({ type: "cleared" });
    });
    headingRef.current?.focus();
  }

  return (
    <>
      <ProductList onAdd={add} />
      <section className="cart" aria-labelledby={headingId}>
        <h2 id={headingId} tabIndex={-1} ref={headingRef}>Cart</h2>
        <fieldset className="view">
          <legend>View</legend>
          <label>
            <input type="checkbox" checked={compactLines} onChange={toggleCompactLines} />
            Compact lines
          </label>
          <label>
            <input
              type="checkbox"
              checked={showTaxBreakdown}
              onChange={toggleTaxBreakdown}
            />
            Show tax breakdown
          </label>
        </fieldset>
        <CartLines
          lines={lines}
          onQuantityChange={(productId, quantity) =>
            dispatch({ type: "quantityChanged", productId, quantity })
          }
          onRemove={(productId) => dispatch({ type: "removed", productId })}
          quantityRef={quantityRef}
        />
        {totals !== null && (
          <dl className="totals">
            {showTaxBreakdown && (
              <>
                <dt>Subtotal</dt>
                <dd className="subtotal">{formatMoney(totals.subtotal)}</dd>
                <dt>Tax</dt>
                <dd className="tax">{formatMoney(totals.tax)}</dd>
              </>
            )}
            <dt>Total</dt>
            <dd className="total">{formatMoney(totals.total)}</dd>
          </dl>
        )}
        {lines.length > 0 && (
          <Button variant="danger" onClick={() => setConfirming(true)}>Clear cart</Button>
        )}
        {/* Mounted with an empty cart too, so "Order ... placed." stays on screen */}
        <ErrorBoundary fallback={() => <p>Checkout is unavailable. Reload the page.</p>}>
          <CheckoutForm
            lines={lines}
            estimatedTotal={totals?.total ?? null}
            onPlaced={() => dispatch({ type: "cleared" })} // only once the server agrees
          />
        </ErrorBoundary>
      </section>
      {/* A modal dialog shows in the top layer wherever it sits in the DOM. */}
      <Dialog
        open={confirming}
        title="Clear the cart?"
        initialFocusRef={keepRef}
        onClose={() => setConfirming(false)}
      >
        <p>This removes every line from the cart. You cannot undo it.</p>
        <Button ref={keepRef} onClick={() => setConfirming(false)}>
          Keep items
        </Button>{" "}
        <Button variant="danger" onClick={clear}>Yes, clear cart</Button>
      </Dialog>
    </>
  );
}
