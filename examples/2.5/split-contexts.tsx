// file: examples/2.5/split-contexts.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useReducer } from "react";
import type { Context, Dispatch, ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Tenant = { id: string; locale: string };
type Cart = { count: number };
type Action = { type: "added" };
const tenant: Tenant = { id: "acme-jp", locale: "ja-JP" }; // module-level: stable
const renders = { badge: 0, button: 0, count: 0 }; // demo only

function cartReducer(cart: Cart, action: Action): Cart {
  return action.type === "added" ? { count: cart.count + 1 } : cart;
}

// A custom hook that fails fast when a provider is missing (as useTenant does).
function useRequired<T>(context: Context<T | null>): T {
  const value = use(context);
  if (value === null) throw new Error("missing provider");
  return value;
}

// Broken: one "AppContext" holds the tenant, the cart and dispatch.
type App = { tenant: Tenant; cart: Cart; dispatch: Dispatch<Action> };
const AppContext = createContext<App | null>(null);

function AppProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { count: 0 });
  return <AppContext value={{ tenant, cart, dispatch }}>{children}</AppContext>;
}

function AppBadge() {
  renders.badge += 1;
  return <p>{useRequired(AppContext).tenant.id}</p>;
}

function AppButton() {
  renders.button += 1;
  const { dispatch } = useRequired(AppContext);
  return <button onClick={() => dispatch({ type: "added" })}>Add</button>;
}

function AppCount() {
  renders.count += 1;
  return <p>{useRequired(AppContext).cart.count}</p>;
}

// Fixed: split by how often values change, and split cart state from dispatch.
const TenantContext = createContext<Tenant | null>(null);
const CartStateContext = createContext<Cart | null>(null);
const CartDispatchContext = createContext<Dispatch<Action> | null>(null);

function SplitProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { count: 0 });
  return (
    <TenantContext value={tenant}>
      <CartDispatchContext value={dispatch}>
        <CartStateContext value={cart}>{children}</CartStateContext>
      </CartDispatchContext>
    </TenantContext>
  );
}

function SplitBadge() {
  renders.badge += 1;
  return <p>{useRequired(TenantContext).id}</p>;
}

function SplitButton() {
  renders.button += 1;
  const dispatch = useRequired(CartDispatchContext); // the same function every render
  return <button onClick={() => dispatch({ type: "added" })}>Add</button>;
}

function SplitCount() {
  renders.count += 1;
  return <p>{useRequired(CartStateContext).count}</p>;
}

const apps = {
  merged: <AppProvider><AppBadge /><AppButton /><AppCount /></AppProvider>,
  split: <SplitProvider><SplitBadge /><SplitButton /><SplitCount /></SplitProvider>,
};
for (const [name, app] of Object.entries(apps)) {
  Object.assign(renders, { badge: 0, button: 0, count: 0 });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(app)); // no <StrictMode>, so counts are not doubled
  for (let click = 0; click < 3; click += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  const counts = Object.entries(renders).map(([reader, n]) => `${reader} ${n}`);
  console.log(`${name.padEnd(6)} after mount and 3 adds:`, counts.join(", "));
  await act(() => root.unmount());
}
await cleanup();
