// file: examples/2.5/context-update.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState } from "react";
import { createRoot } from "react-dom/client";

const LocaleContext = createContext("en-US");

function Greeting() {
  const locale = use(LocaleContext);
  return <p>{`locale: ${locale}`}</p>;
}

// The context stores nothing itself: the value comes from App's state.
function App() {
  const [locale, setLocale] = useState("en-US");
  return (
    <LocaleContext value={locale}>
      <button onClick={() => setLocale("ja-JP")}>Japanese</button>
      <Greeting />
    </LocaleContext>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<App />));
console.log(container.querySelector("p")?.textContent);
await act(() => container.querySelector("button")?.click());
console.log(container.querySelector("p")?.textContent);
await act(() => root.unmount());
await cleanup();
