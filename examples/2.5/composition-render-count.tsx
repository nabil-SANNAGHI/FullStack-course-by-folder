// file: examples/2.5/composition-render-count.tsx
import { cleanup } from "./dom.ts";
import { act, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

let priceRenders = 0; // demo only

function Price({ locale }: { locale: string }) {
  priceRenders += 1;
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: "JPY" });
  return <span>{format.format(12500)}</span>;
}

// Each middle layer owns an `open` toggle: its own state, unrelated to the price.
function SummaryDrilled({ locale }: { locale: string }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</button>
      <Price locale={locale} />
    </section>
  );
}

function SummaryComposed({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</button>
      {children}
    </section>
  );
}

function PageDrilled() {
  return <SummaryDrilled locale="ja-JP" />;
}

function PageComposed() {
  return <SummaryComposed><Price locale="ja-JP" /></SummaryComposed>;
}

for (const Page of [PageDrilled, PageComposed]) {
  priceRenders = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Page />)); // no <StrictMode>, so counts are not doubled
  for (let click = 0; click < 3; click += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  const label = `${Page.name.padEnd(12)} Price renders after mount and 3 clicks`;
  console.log(`${label}: ${priceRenders}`);
  await act(() => root.unmount());
}
await cleanup();
