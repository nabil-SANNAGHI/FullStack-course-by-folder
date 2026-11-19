// file: examples/2.3/lift-state.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

const products = ["Acme mug", "Acme lamp", "Desk lamp"] as const;

type SearchBoxProps = { query: string; onQueryChange: (query: string) => void };
function SearchBox({ query, onQueryChange }: SearchBoxProps) {
  return <input value={query} onChange={(e) => onQueryChange(e.target.value)} />;
}
function ResultCount({ shown, total }: { shown: number; total: number }) {
  return <p>{`${shown} of ${total} products`}</p>;
}
function ProductList({ names }: { names: readonly string[] }) {
  return <ul>{names.map((name) => <li key={name}>{name}</li>)}</ul>;
}

// The closest common parent of all three owns the query: one source of truth.
function ProductSearch() {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = products.filter((name) => name.toLowerCase().includes(needle));
  return (
    <>
      <SearchBox query={query} onQueryChange={setQuery} />
      <ResultCount shown={matches.length} total={products.length} />
      <ProductList names={matches} />
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<ProductSearch />));
const input = container.querySelector("input");
if (input === null) throw new Error("no input");
const show = (step: string) => {
  const items = [...container.querySelectorAll("li")].map((li) => li.textContent);
  const count = container.querySelector("p")?.textContent;
  console.log(`${step.padEnd(12)} ${count}: ${items.join(", ")}`);
};
show("mount");
await act(() => type(input, "lamp"));
show('type "lamp"');
await act(() => type(input, "mug"));
show('type "mug"');
await act(() => root.unmount());
await cleanup();
