// file: acme-orders/web/test/before/CartLinesIndexKey.tsx
// The index-keyed first version of src/cart/CartLines.tsx (Section 2.2.6), kept so the
// failing test next to it can be run on purpose. Not imported by the app.
import { formatMoney } from "../../src/domain/money.ts";
import type { Money } from "../../src/domain/money.ts";

export type CartLine = {
  readonly productId: string;
  readonly name: string;
  readonly quantity: number;
  readonly unitPrice: Money;
};

type CartLinesProps = {
  lines: readonly CartLine[];
  locale: string;
};

// Integer minor units times an integer quantity: exact, no rounding needed.
function lineTotal(line: CartLine): Money {
  return {
    amountMinor: line.unitPrice.amountMinor * line.quantity,
    currency: line.unitPrice.currency,
  };
}

export function CartLines({ lines, locale }: CartLinesProps) {
  if (lines.length === 0) {
    return <p className="empty">Your cart is empty.</p>;
  }
  return (
    <ul className="cart-lines">
      {lines.map((line, index) => (
        <li key={index} data-product-id={line.productId}>
          <span className="name">{line.name}</span>
          <span className="quantity">Qty {line.quantity}</span>
          <span className="unit-price">{formatMoney(line.unitPrice, locale)}</span>
          <span className="line-total">{formatMoney(lineTotal(line), locale)}</span>
          <input className="note" aria-label={`Packer note for ${line.name}`} />
        </li>
      ))}
    </ul>
  );
}
