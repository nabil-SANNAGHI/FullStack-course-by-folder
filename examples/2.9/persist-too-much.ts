// file: examples/2.9/persist-too-much.ts
import { cleanup } from "./dom.ts";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type Line = { sku: string; priceCents: number; quantity: number };
type Cart = { lines: Line[]; totalCents: number; add: (line: Line) => void };
const total = (lines: Line[]) => lines.reduce((n, l) => n + l.priceCents * l.quantity, 0);

// Broken: no partialize, so the derived total is saved next to the lines.
const createCart = () =>
  create<Cart>()(
    persist(
      (set) => ({
        lines: [],
        totalCents: 0,
        add: (line) =>
          set((s) => {
            const lines = [...s.lines, line];
            return { lines, totalCents: total(lines) };
          }),
      }),
      { name: "acme:cart:us" },
    ),
  );

createCart().getState().add({ sku: "LAMP-01", priceCents: 900, quantity: 2 });
const saved: unknown = JSON.parse(localStorage.getItem("acme:cart:us") ?? "null");
if (typeof saved === "object" && saved !== null && "state" in saved) {
  console.log(`saved keys: ${Object.keys(Object(saved.state)).join(", ")}`); // no `add`
}

// A saved total that no longer matches the lines (edited, or an old pricing rule).
const edited = '{"state":{"lines":[{"sku":"LAMP-01","priceCents":900,"quantity":2}],' +
  '"totalCents":1},"version":0}';
localStorage.setItem("acme:cart:us", edited);
const reloaded = createCart().getState();
const sum = total(reloaded.lines);
console.log(`reloaded: lines add up to ${sum}, total shows ${reloaded.totalCents}`);
await cleanup();
