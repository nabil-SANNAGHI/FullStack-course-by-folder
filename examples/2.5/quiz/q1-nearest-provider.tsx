// file: examples/2.5/quiz/q1-nearest-provider.tsx
import { cleanup } from "../dom.ts";
import { act, createContext, use } from "react";
import { createRoot } from "react-dom/client";

const CurrencyContext = createContext("USD");

function Price({ label }: { label: string }) {
  return <li>{`${label}: ${use(CurrencyContext)}`}</li>;
}

function Store() {
  const own = use(CurrencyContext); // read by Store itself
  return (
    <CurrencyContext value="EUR">
      <li>{`store itself: ${own}`}</li>
      <Price label="store price" />
    </CurrencyContext>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <ul>
      <Price label="header" />
      <CurrencyContext value="JPY">
        <Store />
        <Price label="footer" />
      </CurrencyContext>
    </ul>,
  ),
);
const items = [...container.querySelectorAll("li")].map((li) => li.textContent);
console.log(items.join(" | "));
await act(() => root.unmount());
await cleanup();
