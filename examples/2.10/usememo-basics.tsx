// file: examples/2.10/usememo-basics.tsx
import { cleanup, type } from "./dom.ts";
import { act, StrictMode, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
// Demo only: a module-level counter changed during render. Fine uncompiled; Section
// 2.10.5 shows why React Compiler refuses to compile a component that does this.
let calculations = 0;

function filterCustomers(query: string): string[] {
  calculations++;
  const q = query.toLowerCase();
  return customers.filter((c) => c.toLowerCase().includes(q));
}

function Search() {
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  // Runs on mount, then again only when `query` changed (Object.is).
  const visible = useMemo(() => filterCustomers(query), [query]);
  return (
    <div className={dark ? "dark" : "light"}>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <button onClick={() => setDark((d) => !d)}>theme</button>
      <p>{visible.join(", ")}</p>
    </div>
  );
}

async function run(title: string, app: ReactNode): Promise<void> {
  console.log(title);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const step = async (name: string, action: () => void): Promise<void> => {
    calculations = 0;
    await act(action);
    const shown = container.querySelector("p")?.textContent;
    console.log(`  ${name.padEnd(10)} calculations ${calculations}: ${shown}`);
  };
  await step("mount", () => root.render(app));
  const input = container.querySelector("input");
  const button = container.querySelector("button");
  if (input === null || button === null) throw new Error("not rendered");
  await step("theme", () => button.click());
  await step("type ma", () => type(input, "ma"));
  await step("theme", () => button.click());
  await act(() => root.unmount());
}

await run("<Search />", <Search />);
await run("<StrictMode><Search /></StrictMode>", <StrictMode><Search /></StrictMode>);
await cleanup();
