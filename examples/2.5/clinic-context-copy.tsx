// file: examples/2.5/clinic-context-copy.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

const LocaleContext = createContext("en-US");
// demo only: the locale each reader rendered, render by render
const seen = { Copied: [] as string[], Synced: [] as string[], Direct: [] as string[] };

// Broken 1: the context value only seeds local state, on the first render.
function Copied() {
  const [locale] = useState(use(LocaleContext));
  seen.Copied.push(locale);
  return <p>{locale}</p>;
}

// Broken 2: an effect copies the value into state after each change.
function Synced() {
  const fromContext = use(LocaleContext);
  const [locale, setLocale] = useState(fromContext);
  useEffect(() => setLocale(fromContext), [fromContext]);
  seen.Synced.push(locale);
  return <p>{locale}</p>;
}

// Fixed: read the context during render; there is no copy to go stale.
function Direct() {
  const locale = use(LocaleContext);
  seen.Direct.push(locale);
  return <p>{locale}</p>;
}

function App({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState("en-US");
  return (
    <LocaleContext value={locale}>
      <button onClick={() => setLocale("ja-JP")}>Japanese</button>
      {children}
    </LocaleContext>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
const readers = <><Copied /><Synced /><Direct /></>;
await act(() => root.render(<App>{readers}</App>)); // no <StrictMode>
await act(() => container.querySelector("button")?.click());
for (const [name, values] of Object.entries(seen)) {
  console.log(`${name.padEnd(6)} rendered: ${values.join(", ")}`);
}
await act(() => root.unmount());
await cleanup();
