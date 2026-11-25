// file: examples/2.9/clinic-stored-derived.ts
import { createStore } from "zustand/vanilla";

type Line = { sku: string; quantity: number };
// Broken: itemCount is stored next to lines, so every action must update both.
type CartState = {
  lines: Line[];
  itemCount: number;
  add: (sku: string) => void;
  remove: (sku: string) => void;
};

const cart = createStore<CartState>()((set) => ({
  lines: [],
  itemCount: 0,
  add: (sku) =>
    set((s) => ({
      lines: [...s.lines, { sku, quantity: 1 }],
      itemCount: s.itemCount + 1,
    })),
  remove: (sku) => set((s) => ({ lines: s.lines.filter((l) => l.sku !== sku) })),
}));

// Fixed: derive the count from lines in a selector; there is nothing to forget.
const selectItemCount = (s: { lines: Line[] }) =>
  s.lines.reduce((n, l) => n + l.quantity, 0);

const report = (label: string) => {
  const s = cart.getState();
  const skus = s.lines.map((l) => l.sku).join(",");
  console.log(`${label.padEnd(10)} lines [${skus}]  stored itemCount ${s.itemCount}` +
    `  selectItemCount ${selectItemCount(s)}`);
};
cart.getState().add("LAMP-01");
cart.getState().add("MUG-02");
report("add x2");
cart.getState().remove("MUG-02");
report("remove");
