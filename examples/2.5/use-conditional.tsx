// file: examples/2.5/use-conditional.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useContext, useState } from "react";
import { createRoot } from "react-dom/client";

const LocaleContext = createContext("en-US");

// `use` may run after an early return: it is not bound to the hook call order.
function WithUse({ hidden }: { hidden: boolean }) {
  if (hidden) return null;
  const locale = use(LocaleContext);
  return <p>{`use: ${locale}`}</p>;
}

// Breaks the Rules of Hooks (Section 2.3.2): useContext after an early return.
function WithUseContext({ hidden }: { hidden: boolean }) {
  const [label] = useState("useContext");
  if (hidden) return null;
  const locale = useContext(LocaleContext);
  return <p>{`${label}: ${locale}`}</p>;
}

const container = document.createElement("div");
const root = createRoot(container);
for (const hidden of [true, false]) {
  await act(() =>
    root.render(
      <LocaleContext value="ja-JP">
        <WithUse hidden={hidden} />
        <WithUseContext hidden={hidden} />
      </LocaleContext>,
    ),
  );
  console.log(`hidden=${hidden}:`, container.innerHTML || "(empty)");
}
await act(() => root.unmount());
await cleanup();
