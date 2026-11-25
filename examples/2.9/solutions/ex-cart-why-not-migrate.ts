// file: examples/2.9/solutions/ex-cart-why-not-migrate.ts
// Why ex-cart-migration.ts does not use persist's `migrate`: two attempts with it.
import { cleanup } from "../dom.ts"; // for localStorage
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

type Cart = { lines: { productId: string }[] };
const v1 = JSON.stringify({ lines: [{ productId: "lamp" }] }); // raw CartState, 2.4.7

let calls = 0;
const createCart = (name: string) =>
  createStore<Cart>()(
    persist((): Cart => ({ lines: [] }), {
      name,
      version: 1, // anything saved with another version number goes through migrate
      migrate: (old) => {
        calls += 1;
        return old as Cart;
      },
    }),
  );

// (a) The new key: persist reads only acme-orders:cart:t-1:v2, which holds nothing.
localStorage.setItem("acme-orders:cart:t-1:v1", v1);
const a = createCart("acme-orders:cart:t-1:v2");
console.log(`(a) name :v2 -> lines ${a.getState().lines.length}, migrate calls ${calls}`);

// (b) The old key: the raw value has no { state, version } envelope, so there is
// no version to compare and nothing under `state`.
const b = createCart("acme-orders:cart:t-1:v1");
console.log(`(b) name :v1 -> lines ${b.getState().lines.length}, migrate calls ${calls}`);
await cleanup();
