// file: examples/2.9/url-effect-sync.tsx
import { cleanup, type } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

function readQuery(): string {
  return new URLSearchParams(location.search).get("q") ?? "";
}
function writeQuery(q: string, who: string) {
  const search = q === "" ? "" : `?${new URLSearchParams({ q }).toString()}`;
  history.replaceState(null, "", `${location.pathname}${search}`);
  console.log(`  ${who} wrote URL "${location.search}"`);
}

// Broken: a second copy of the URL in state, kept in sync by two effects.
function SyncedSearch() {
  const [q, setQ] = useState("");
  console.log(`  render q="${q}"`);
  useEffect(() => setQ(readQuery()), []); // URL -> state, after the first paint
  useEffect(() => writeQuery(q, "effect"), [q]); // state -> URL
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}

// Fixed: one source of truth. Render reads the URL; a change writes the URL, and the
// state update only asks React to render again (Section 2.9.3 replaces this counter).
function DerivedSearch() {
  const [, setVersion] = useState(0);
  const q = readQuery(); // derived during render, never copied
  console.log(`  render q="${q}"`);
  function change(next: string) {
    writeQuery(next, "handler");
    setVersion((v) => v + 1);
  }
  return <input value={q} onChange={(e) => change(e.target.value)} />;
}

const versions = [["broken", SyncedSearch], ["fixed", DerivedSearch]] as const;
for (const [title, Search] of versions) {
  console.log(`${title}: open /orders?q=ada, then type "adam"`);
  history.replaceState(null, "", "/orders?q=ada");
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Search />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("not rendered");
  await act(() => type(input, "adam"));
  console.log(`  final URL "${location.search}", field "${input.value}"`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
