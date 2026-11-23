// file: examples/2.5/boolean-props.tsx
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

const yen = (amount: number) =>
  new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(amount);

type Flags = { showTax?: boolean; showDiscount?: boolean; compact?: boolean };

// Broken: one component, three flags, eight combinations. `compact` was written before
// discounts existed, and nobody tested it together with `showDiscount`.
function OrderTotals({ showTax = false, showDiscount = false, compact = false }: Flags) {
  const subtotal = 10000;
  const discount = showDiscount ? 1000 : 0;
  const tax = showTax ? 720 : 0;
  if (compact) return <p>{`Total ${yen(subtotal + tax)}`}</p>;
  return (
    <ul>
      <li>{`Subtotal ${yen(subtotal)}`}</li>
      {showDiscount && <li>{`Discount -${yen(discount)}`}</li>}
      {showTax && <li>{`Tax ${yen(tax)}`}</li>}
      <li>{`Total ${yen(subtotal - discount + tax)}`}</li>
    </ul>
  );
}

console.log(renderToString(<OrderTotals showDiscount />));
console.log(renderToString(<OrderTotals showDiscount compact />));

// Fixed: the caller computes the total once and composes the rows it wants.
function Totals({ rows, total }: { rows?: ReactNode; total: number }) {
  return <ul>{rows}<li>{`Total ${yen(total)}`}</li></ul>;
}

const total = 10000 - 1000;
console.log(renderToString(<Totals total={total} />)); // compact: no rows
