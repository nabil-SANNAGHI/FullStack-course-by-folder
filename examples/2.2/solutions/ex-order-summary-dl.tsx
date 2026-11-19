// file: examples/2.2/solutions/ex-order-summary-dl.tsx
import { Fragment } from "react";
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

type Row = { id: string; label: string; value: string };
type OrderSummaryProps = Readonly<{ subtotal: Money; discount: Money; locale: string }>;

function OrderSummary({ subtotal, discount, locale }: OrderSummaryProps) {
  if (discount.currency !== subtotal.currency) {
    throw new RangeError("subtotal and discount must use the same currency");
  }
  const total: Money = {
    amountMinor: subtotal.amountMinor - discount.amountMinor,
    currency: subtotal.currency,
  };
  const rows: Row[] = [
    { id: "subtotal", label: "Subtotal", value: formatMoney(subtotal, locale) },
  ];
  if (discount.amountMinor > 0) {
    const value = `-${formatMoney(discount, locale)}`;
    rows.push({ id: "discount", label: "Discount", value });
  }
  rows.push({ id: "total", label: "Total", value: formatMoney(total, locale) });
  return (
    <dl>
      {rows.map((row) => (
        // <>...</> cannot take a key; Fragment groups the pair without a wrapper.
        <Fragment key={row.id}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

const subtotal: Money = { amountMinor: 4_990, currency: "USD" };
for (const amountMinor of [500, 0]) {
  const discount: Money = { amountMinor, currency: "USD" };
  const html = renderToStaticMarkup(
    <OrderSummary subtotal={subtotal} discount={discount} locale="en-US" />,
  );
  console.log(`discount ${amountMinor}:`);
  console.log(html.replaceAll("</dd><dt>", "</dd>\n<dt>")); // one pair per line
}
