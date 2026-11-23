// file: examples/2.5/solutions/ex-compose-header.tsx
import { cleanup } from "../dom.ts";
import { act, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

const renders = { drilled: 0, composed: 0 }; // demo only: leaf renders

// Before: Header owns a menu toggle and drills `name` through Toolbar to the leaf.
function DrilledName({ name }: { name: string }) {
  renders.drilled += 1;
  return <strong>{name}</strong>;
}

function DrilledToolbar({ name }: { name: string }) {
  return <nav><DrilledName name={name} /></nav>;
}

function DrilledHeader({ name }: { name: string }) {
  const [menuOpen, setMenuOpen] = useState(false); // state unrelated to the name
  const label = menuOpen ? "Close" : "Menu";
  return (
    <header>
      <button onClick={() => setMenuOpen(!menuOpen)}>{label}</button>
      <DrilledToolbar name={name} />
    </header>
  );
}

// After: Header and Toolbar take a `user` slot; only the caller knows the name.
function ComposedName({ name }: { name: string }) {
  renders.composed += 1;
  return <strong>{name}</strong>;
}

function ComposedToolbar({ user }: { user: ReactNode }) {
  return <nav>{user}</nav>;
}

function ComposedHeader({ user }: { user: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false); // state unrelated to the name
  const label = menuOpen ? "Close" : "Menu";
  return (
    <header>
      <button onClick={() => setMenuOpen(!menuOpen)}>{label}</button>
      <ComposedToolbar user={user} />
    </header>
  );
}

const pages = {
  drilled: <DrilledHeader name="Ada" />,
  composed: <ComposedHeader user={<ComposedName name="Ada" />} />,
};
for (const [name, page] of Object.entries(pages)) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(page)); // no <StrictMode>, so counts are not doubled
  for (let click = 0; click < 3; click += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  const leaf = container.querySelector("strong")?.textContent;
  console.log(`${name.padEnd(8)} leaf "${leaf}" renders after mount and 3 clicks:`,
    renders[name as keyof typeof renders]);
  await act(() => root.unmount());
}
await cleanup();
