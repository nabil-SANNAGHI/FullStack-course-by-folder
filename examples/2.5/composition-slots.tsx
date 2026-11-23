// file: examples/2.5/composition-slots.tsx
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

// Smallest example: `children` plus a named slot prop, `title`.
function Card({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return <section><h2>{title}</h2>{children}</section>;
}

console.log(renderToString(<Card title={<em>Order 1042</em>}>Shipped</Card>));
console.log(renderToString(<Card>No title</Card>)); // the slot is left empty

// Realistic: OrderPage from drilling.tsx, rewritten with composition.
type Money = { amountMinor: number; currency: string };

function Price({ money, locale }: { money: Money; locale: string }) {
  const { currency } = money;
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  return <span lang={locale}>{format.format(money.amountMinor)}</span>;
}

function TotalRow({ children }: { children: ReactNode }) {
  return <p>Total: {children}</p>;
}

function OrderSummary({ children }: { children: ReactNode }) {
  return <section>{children}</section>;
}

// OrderPage places a `total` slot; it no longer knows about money or locale.
function OrderPage({ total }: { total: ReactNode }) {
  return <main><OrderSummary><TotalRow>{total}</TotalRow></OrderSummary></main>;
}

// The owner of the data renders the leaf itself.
function App() {
  const money: Money = { amountMinor: 12500, currency: "JPY" };
  return <OrderPage total={<Price money={money} locale="ja-JP" />} />;
}

console.log(renderToString(<App />));
