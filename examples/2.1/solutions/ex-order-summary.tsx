// file: examples/2.1/solutions/ex-order-summary.tsx
import { renderToStaticMarkup } from "react-dom/server";
import { formatMoney } from "../../../acme-orders/web/src/domain/money.ts";
import type { Money } from "../../../acme-orders/web/src/domain/money.ts";

type OrderSummaryProps = Readonly<{
  subtotal: Money;
  discount: Money; // same currency as subtotal
  locale: string;
}>;

function OrderSummary({ subtotal, discount, locale }: OrderSummaryProps) {
  if (discount.currency !== subtotal.currency) {
    throw new RangeError("subtotal and discount must use the same currency");
  }
  // Integer minor units: subtraction is exact, no floating-point rounding.
  const total: Money = {
    amountMinor: subtotal.amountMinor - discount.amountMinor,
    currency: subtotal.currency,
  };
  return (
    <div>
      <p>Subtotal: {formatMoney(subtotal, locale)}</p>
      {/* a boolean left side: a 0 discount renders nothing, not "0" */}
      {discount.amountMinor > 0 && <p>Discount: -{formatMoney(discount, locale)}</p>}
      <p>Total: {formatMoney(total, locale)}</p>
    </div>
  );
}

const subtotal: Money = { amountMinor: 4_990, currency: "USD" };
for (const amountMinor of [500, 0]) {
  const discount: Money = { amountMinor, currency: "USD" };
  const html = renderToStaticMarkup(
    <OrderSummary subtotal={subtotal} discount={discount} locale="en-US" />,
  );
  console.log(`discount ${amountMinor}:`);
  console.log(html);
}
