// file: examples/2.1/solutions/ex-order-summary.tsx
import { renderToStaticMarkup } from "react-dom/server";

// Money and formatMoney copied from Section 2.1.7 (examples never import acme-orders/).
type Money = {
  readonly amountMinor: number; // integer minor units: cents for USD
  readonly currency: string; // ISO 4217 code
};

function formatMoney(money: Money, locale: string): string {
  const { amountMinor, currency } = money;
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${amountMinor}`);
  }
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const scale = format.resolvedOptions().maximumFractionDigits;
  if (scale === undefined) {
    throw new RangeError(`no minor-unit digits known for ${currency}`);
  }
  const digits = String(Math.abs(amountMinor)).padStart(scale + 1, "0");
  const point = digits.length - scale;
  const sign = amountMinor < 0 ? "-" : "";
  const decimal = `${sign}${digits.slice(0, point)}.${digits.slice(point) || "0"}`;
  return format.format(decimal as Intl.StringNumericLiteral);
}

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
