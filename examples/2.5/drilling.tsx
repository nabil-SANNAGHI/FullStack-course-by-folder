// file: examples/2.5/drilling.tsx
import { renderToString } from "react-dom/server";

// Yen has no minor unit, so `amountMinor` is a whole number of yen here.
type Money = { amountMinor: number; currency: string };
type Drilled = { money: Money; locale?: string };

function Price({ money, locale = "en-US" }: Drilled) {
  const { currency } = money;
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  return <span lang={locale}>{format.format(money.amountMinor)}</span>;
}

// TotalRow receives `locale` but a refactor stopped passing it on. TypeScript is
// silent: `locale` is optional, so Price falls back to its default.
function TotalRow({ money }: Drilled) {
  return <p>Total: <Price money={money} /></p>;
}

// OrderSummary and OrderPage never use `locale`; they only hand it down.
function OrderSummary({ money, locale }: Drilled) {
  return <section><TotalRow money={money} locale={locale} /></section>;
}

function OrderPage({ money, locale }: Drilled) {
  return <main><OrderSummary money={money} locale={locale} /></main>;
}

const total: Money = { amountMinor: 12500, currency: "JPY" };
console.log(renderToString(<Price money={total} locale="ja-JP" />));
console.log(renderToString(<OrderPage money={total} locale="ja-JP" />));
