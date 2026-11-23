// file: examples/2.5/quiz/q5-literal-value.tsx
import { cleanup } from "../dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

const LocaleContext = createContext<unknown>(null);
let readerRenders = 0; // demo only

function Reader() {
  readerRenders += 1;
  use(LocaleContext);
  return <p>reader</p>;
}

function ObjectLiteral({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  return (
    <LocaleContext value={{ locale: "en-US" }}>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      {children}
    </LocaleContext>
  );
}

function StringLiteral({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  return (
    <LocaleContext value="en-US">
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      {children}
    </LocaleContext>
  );
}

function StateObject({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  const [settings] = useState({ locale: "en-US" });
  return (
    <LocaleContext value={settings}>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      {children}
    </LocaleContext>
  );
}

for (const Provider of [ObjectLiteral, StringLiteral, StateObject]) {
  readerRenders = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Provider><Reader /></Provider>)); // no <StrictMode>
  await act(() => container.querySelector("button")?.click());
  await act(() => container.querySelector("button")?.click());
  console.log(`${Provider.name}: reader ${readerRenders}`);
  await act(() => root.unmount());
}
await cleanup();
