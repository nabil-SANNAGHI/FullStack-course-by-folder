// file: examples/2.5/solutions/ex-split-cart-context.tsx
import { cleanup } from "../dom.ts";
import { act, createContext, use, useReducer } from "react";
import type { Context, Dispatch, ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Cart = { quantity: number };
type Action = "increment";
const renders = { bar: 0, qty: 0 }; // demo only

function cartReducer(cart: Cart, action: Action): Cart {
  return action === "increment" ? { quantity: cart.quantity + 1 } : cart;
}

function useRequired<T>(context: Context<T | null>): T {
  const value = use(context);
  if (value === null) throw new Error("missing cart provider");
  return value;
}

// Before: one context holds the cart and dispatch in a new object every render.
type CartBundle = { cart: Cart; dispatch: Dispatch<Action> };
const CartContext = createContext<CartBundle | null>(null);

function CombinedProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { quantity: 0 });
  return <CartContext value={{ cart, dispatch }}>{children}</CartContext>;
}

function CombinedAddBar() {
  renders.bar += 1;
  const { dispatch } = useRequired(CartContext);
  return <button onClick={() => dispatch("increment")}>Add</button>;
}

function CombinedQuantity() {
  renders.qty += 1;
  return <p>{useRequired(CartContext).cart.quantity}</p>;
}

// After: state and dispatch in separate contexts; dispatch never changes identity.
const CartStateContext = createContext<Cart | null>(null);
const CartDispatchContext = createContext<Dispatch<Action> | null>(null);

function SplitProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, { quantity: 0 });
  return (
    <CartDispatchContext value={dispatch}>
      <CartStateContext value={cart}>{children}</CartStateContext>
    </CartDispatchContext>
  );
}

function SplitAddBar() {
  renders.bar += 1;
  const dispatch = useRequired(CartDispatchContext);
  return <button onClick={() => dispatch("increment")}>Add</button>;
}

function SplitQuantity() {
  renders.qty += 1;
  return <p>{useRequired(CartStateContext).quantity}</p>;
}

const apps = {
  combined: <CombinedProvider><CombinedAddBar /><CombinedQuantity /></CombinedProvider>,
  split: <SplitProvider><SplitAddBar /><SplitQuantity /></SplitProvider>,
};
for (const [name, app] of Object.entries(apps)) {
  Object.assign(renders, { bar: 0, qty: 0 });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(app)); // no <StrictMode>, so counts are not doubled
  for (let click = 0; click < 3; click += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  const quantity = container.querySelector("p")?.textContent;
  console.log(`${name.padEnd(8)} bar ${renders.bar}, qty ${renders.qty};` +
    ` quantity ${quantity}`);
  await act(() => root.unmount());
}
await cleanup();
