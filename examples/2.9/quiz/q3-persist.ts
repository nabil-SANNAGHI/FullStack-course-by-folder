// file: examples/2.9/quiz/q3-persist.ts
import { cleanup } from "../dom.ts"; // for localStorage
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

type Cart = { skus: string[]; add: (sku: string) => void };
const createCart = () =>
  createStore<Cart>()(
    persist(
      (set) => ({
        skus: [],
        add: (sku) => set((s) => ({ skus: [...s.skus, sku] })),
      }),
      { name: "quiz:cart", partialize: (s) => ({ skus: s.skus }) },
    ),
  );

localStorage.setItem("quiz:cart", '{"state":{"skus":["mug"'); // corrupt JSON
const first = createCart();
console.log(`corrupt: ${first.getState().skus.length}, ${first.persist.hasHydrated()}`);
first.getState().add("lamp");
console.log(`saved:   ${localStorage.getItem("quiz:cart")}`);

const second = createCart(); // like a reload
console.log(`valid:   ${second.getState().skus.length}, ${second.persist.hasHydrated()}`);
await cleanup();
