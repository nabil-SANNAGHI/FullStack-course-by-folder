// file: examples/2.2/lab/CartLinesIndexKey.tsx
import { formatMoney } from "../../../acme-orders/web/src/domain/money.ts";
import type { Money } from "../../../acme-orders/web/src/domain/money.ts";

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
