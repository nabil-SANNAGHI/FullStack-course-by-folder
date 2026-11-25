// file: examples/2.9/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { create, useStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { createStore } from "zustand/vanilla";
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { safeLocalStorage } from "./safe-storage.ts"; // a failed save never throws

const renders = { badge: 0, summary: 0 }; // demo only

// 1. The URL is an external store: shareable state, validated, never copied to state.
const listeners = new Set<() => void>();
function subscribe(listener: () => void) { // module level: one subscription per reader
  listeners.add(listener);
  addEventListener("popstate", listener); // only Back and Forward fire popstate
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}
const getSearch = () => location.search; // a string: Object.is-stable while unchanged
function setStatus(status: string) {
  history.replaceState(null, "", `?status=${status}`); // push for deliberate steps
  for (const listener of listeners) listener(); // pushState/replaceState fire no event
}
function useStatus(): "open" | "all" {
  const status = new URLSearchParams(useSyncExternalStore(subscribe, getSearch))
    .get("status");
  return status === "open" ? "open" : "all"; // the URL is user input: default it
}

// 2. Device-wide preferences: one global Zustand store, persisted.
type Prefs = { compact: boolean; toggle: () => void };
const usePrefs = create<Prefs>()( // curried create<T>() for typed middleware
  persist(
    (set) => ({ compact: false, toggle: () => set((s) => ({ compact: !s.compact })) }),
    { name: "acme:prefs", partialize: (s) => ({ compact: s.compact }) }, // data only
  ),
);

// 3. Tenant data: one scoped store per tenant, created by a factory.
type Line = { sku: string; quantity: number };
type Cart = { lines: Line[]; add: (sku: string) => void };
const isSaved = (v: unknown): v is { lines: Line[] } => // storage is untrusted input
  typeof v === "object" && v !== null && "lines" in v && Array.isArray(v.lines);
const createCartStore = (tenantId: string) =>
  createStore<Cart>()(persist(
    (set) => ({
      lines: [],
      add: (sku) => set((s) => ({ // copy, never mutate (Section 2.3.4)
        lines: s.lines.some((l) => l.sku === sku)
          ? s.lines.map((l) => (l.sku === sku ? { ...l, quantity: l.quantity + 1 } : l))
          : [...s.lines, { sku, quantity: 1 }],
      })),
    }),
    {
      name: `acme:cart:${tenantId}`, // one key per tenant, one store per tenant
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ lines: s.lines }), // never save functions or derived totals
      // Copy only the checked field: spreading `saved` could overwrite `add`.
      merge: (saved, current) =>
        isSaved(saved) ? { ...current, lines: saved.lines } : current,
    },
  ));
const CartContext = createContext<ReturnType<typeof createCartStore> | null>(null);
function CartProvider(props: { tenantId: string; children: ReactNode }) {
  const [store] = useState(() => createCartStore(props.tenantId)); // once per mount
  // The store object never changes, so the context causes no re-renders.
  return <CartContext value={store}>{props.children}</CartContext>;
}
function useCart<U>(selector: (s: Cart) => U): U {
  const store = use(CartContext);
  if (store === null) throw new Error("useCart needs a <CartProvider>");
  return useStore(store, selector); // subscribes; getState() in render would not
}

// 4. Readers select the smallest slice; derive counts instead of storing them.
const selectCount = (s: Cart) => s.lines.reduce((n, l) => n + l.quantity, 0);
function Badge() {
  renders.badge += 1;
  return <b>{useCart(selectCount)} items</b>; // a number: renders when it changes
}
function Summary() {
  renders.summary += 1;
  // Several values: useShallow, or Zustand 5 loops on a new object every call.
  const { count, add } = useCart(
    useShallow((s) => ({ count: s.lines.length, add: s.add })),
  );
  const compact = usePrefs((s) => s.compact);
  const label = `${count} lines${compact ? "" : " (full)"}`;
  return <button onClick={() => add("mug")}>{label}</button>;
}
function Status() {
  return <p>status={useStatus()}</p>; // the only reader of the URL
}
function Page({ tenantId }: { tenantId: string }) {
  return ( // key: a new tenant mounts a new provider, so a new, already hydrated store
    <CartProvider key={tenantId} tenantId={tenantId}>
      <Status /> <Badge /> <Summary />
    </CartProvider>
  );
}

// 5. Redux Toolkit: reducers mutate an Immer draft OR return a new value, never both.
const slice = createSlice({
  name: "cart",
  initialState: { skus: [] as string[] },
  reducers: {
    added(state, action: PayloadAction<string>) {
      state.skus.push(action.payload); // a draft: Immer builds a new, frozen state
    },
  },
});
const reduxStore = configureStore({ reducer: { cart: slice.reducer } });
const before = reduxStore.getState();
reduxStore.dispatch(slice.actions.added("mug"));
console.log(`redux: ${JSON.stringify(reduxStore.getState())}, old state ` +
  `${JSON.stringify(before)}, frozen ${Object.isFrozen(reduxStore.getState().cart)}`);

// Run: "us" opens a shared link, adds twice, switches to "jp", toggles a preference.
localStorage.setItem("acme:cart:jp", '{"state":{"lines":"oops"},"version":0}'); // bad
history.replaceState(null, "", "/orders?status=open");
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(step: string) {
  console.log(`${step.padEnd(13)} ${container.textContent} ${JSON.stringify(renders)}`);
}
await act(() => root.render(<Page tenantId="us" />));
report("us opened");
const click = () => act(() => container.querySelector("button")?.click());
await click();
report("us +1 mug");
await click();
report("us +1 mug");
await act(() => setStatus("all"));
report("status=all");
await act(() => root.render(<Page tenantId="jp" />));
report("jp (bad save)");
await act(() => usePrefs.getState().toggle()); // getState() is for code outside render
report("compact on");
console.log(`saved us: ${localStorage.getItem("acme:cart:us")}`);
console.log(`saved prefs: ${localStorage.getItem("acme:prefs")}`);
await act(() => root.unmount());
usePrefs.setState(usePrefs.getInitialState(), true); // reset a singleton between tests
await cleanup();
