// file: acme-orders/web/src/cart/CartLines.tsx
import type { RefCallback } from "react";
import type { Money } from "../domain/money.ts";
import { usePreferences } from "../store/preferencesStore.ts";
import { useFormatMoney } from "../tenant/TenantContext.tsx";
import { Button } from "../ui/Button.tsx";
import { MAX_QUANTITY } from "./cartReducer.ts";

export type CartLine = {
  readonly productId: string;
  readonly name: string;
  readonly quantity: number;
  readonly unitPrice: Money;
};

type CartLinesProps = {
  lines: readonly CartLine[];
  // Both optional: without them the lines are read-only, as in Chapter 2.2.
  onQuantityChange?: (productId: string, quantity: number) => void;
  onRemove?: (productId: string) => void;
  // Optional: gives each quantity input a ref callback, so Cart can focus it.
  quantityRef?: (productId: string) => RefCallback<HTMLInputElement>;
};

// Integer minor units times an integer quantity: exact, no rounding needed.
function lineTotal(line: CartLine): Money {
  return {
    amountMinor: line.unitPrice.amountMinor * line.quantity,
    currency: line.unitPrice.currency,
  };
}

export function CartLines(props: CartLinesProps) {
  const { lines, onQuantityChange, onRemove, quantityRef } = props;
  const formatMoney = useFormatMoney(); // before the early return: hooks
  const compactLines = usePreferences((s) => s.compactLines); // a device preference
  if (lines.length === 0) {
    return <p className="empty">Your cart is empty.</p>;
  }
  return (
    <ul className="cart-lines">
      {lines.map((line) => (
        <li key={line.productId} data-product-id={line.productId}>
          <span className="name">{line.name}</span>
          {onQuantityChange === undefined ? (
            <span className="quantity">Qty {line.quantity}</span>
          ) : (
            <input // controlled: the cart state drives the value, onChange writes it
              type="number"
              className="quantity"
              aria-label={`Quantity of ${line.name}`}
              min={1}
              max={MAX_QUANTITY}
              value={line.quantity}
              ref={quantityRef?.(line.productId)}
              onChange={(event) =>
                onQuantityChange(line.productId, Number(event.currentTarget.value))
              }
            />
          )}
          {!compactLines && (
            <span className="unit-price">{formatMoney(line.unitPrice)}</span>
          )}
          <span className="line-total">{formatMoney(lineTotal(line))}</span>
          <input className="note" aria-label={`Packer note for ${line.name}`} />
          {onRemove !== undefined && (
            <Button variant="secondary" onClick={() => onRemove(line.productId)}>
              Remove {line.name}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
