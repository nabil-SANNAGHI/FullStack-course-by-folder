// file: examples/2.3/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup, type } from "./dom.ts";
import { act, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";

type Line = Readonly<{ sku: string; name: string; priceCents: number; qty: number }>;
type Product = Readonly<{ sku: string; name: string; priceCents: number }>;
// Actions say what happened: a discriminated union on `type`.
type Action =
  | { type: "added"; product: Product; qty: number }
  | { type: "quantityChanged"; sku: string; qty: number };

// A reducer is pure: no mutation, no side effects. A change returns new objects
// (spread, map, filter) and shares the rest; a broken rule returns the same state,
// so Object.is finds no change and React bails out (Section 2.3.3).
function linesReducer(lines: readonly Line[], action: Action): readonly Line[] {
  switch (action.type) {
    case "added": {
      const { product, qty } = action;
      if (!lines.some((l) => l.sku === product.sku)) {
        return [...lines, { ...product, qty }];
      }
      return lines.map((l) =>
        l.sku === product.sku ? { ...l, qty: l.qty + qty } : l,
      );
    }
    case "quantityChanged":
      if (!Number.isInteger(action.qty) || action.qty < 1 || action.qty > 99) {
        return lines; // rule broken: same state
      }
      return lines.map((l) => (l.sku === action.sku ? { ...l, qty: action.qty } : l));
    default: {
      const unhandled: never = action; // a missing case is a compile error here
      throw new Error(`unknown action: ${JSON.stringify(unhandled)}`);
    }
  }
}

type CardProps = { product: Product; onAdd: (qty: number) => void };

function ProductCard({ product, onAdd }: CardProps) {
  // State: memory React keeps at this place in the tree. A function as the initial
  // value (lazy initializer) runs only at mount.
  const [picked, setPicked] = useState(() => 1);
  return (
    <p>
      {/* Pass a function to onClick; never call the setter while rendering. Next value
          from the previous one: use an updater, so two calls add two. */}
      <button onClick={() => [1, 2].forEach(() => setPicked((p) => p + 1))}>+2</button>
      <button onClick={() => onAdd(picked)}>Add {product.name}</button>
    </p>
  );
}

let renders = 0; // demo only: counts Cart renders
const mug: Product = { sku: "p-mug", name: "Mug", priceCents: 1250 };

// Lifting state up: Cart is the closest common parent, so it owns the lines; values go
// down as props, callbacks bring actions up.
function Cart() {
  // Hooks at the top level, before any early return (Rules of Hooks).
  const [lines, dispatch] = useReducer(linesReducer, []);
  const [coupon, setCoupon] = useState(""); // controlled: start at "", not undefined
  renders += 1;
  // Derived state: computed during render, never stored, so it cannot drift.
  const totalCents = lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
  function handleAdd(qty: number) {
    dispatch({ type: "added", product: mug, qty });
    // State is a snapshot: this render's `lines` does not change after a dispatch.
    console.log(`handler sees ${lines.length} lines`);
  }
  return (
    <section>
      <ProductCard product={mug} onAdd={handleAdd} />
      {lines.map((l) => (
        // Controlled input: `value` from state, `onChange` writes every edit back.
        <input
          key={l.sku}
          value={l.qty}
          onChange={(e) =>
            dispatch({ type: "quantityChanged", sku: l.sku, qty: Number(e.target.value) })
          }
        />
      ))}
      <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
      <output>{totalCents}</output>
    </section>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Cart />)); // no <StrictMode>, so renders are not doubled
const [plus, add] = container.querySelectorAll("button");
if (plus === undefined || add === undefined) throw new Error("no buttons");

function show(step: string) {
  const fields = [...container.querySelectorAll("input")].map((i) => `"${i.value}"`);
  const total = container.querySelector("output")?.textContent;
  console.log(`${step.padEnd(12)} fields ${fields.join(" ")}, total ${total}, ` +
    `renders ${renders}`);
}

show("mount");
await act(() => plus.click()); // two updaters, one batched render of ProductCard
await act(() => add.click()); // adds 3 mugs
show("+2, Add");
const [qty, couponField] = container.querySelectorAll("input");
if (qty === undefined || couponField === undefined) throw new Error("no inputs");
// The reducer rejects 0 and returns the same state; React puts "3" back. Cart was
// still called once (renders 3): Section 2.3.3's bail-out detail, not to rely on.
await act(() => type(qty, "0"));
show('qty "0"');
await act(() => type(qty, "4"));
show('qty "4"');
await act(() => type(couponField, "save10"));
show("coupon");
await act(() => root.unmount());
await cleanup();
