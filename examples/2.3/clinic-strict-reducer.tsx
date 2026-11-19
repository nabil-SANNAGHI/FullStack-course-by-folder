// file: examples/2.3/clinic-strict-reducer.tsx
import { cleanup } from "./dom.ts";
import { act, StrictMode, useReducer } from "react";
import { createRoot } from "react-dom/client";

type Cart = { readonly items: string[] };
type Added = { type: "added"; name: string };

// Broken: push changes the current state's array, then a new object wraps it.
function mutatingReducer(state: Cart, action: Added): Cart {
  state.items.push(action.name);
  return { items: state.items };
}

// Fixed: a new array; the current state is never touched.
function pureReducer(state: Cart, action: Added): Cart {
  return { items: [...state.items, action.name] };
}

function CartButton({ reducer }: { reducer: typeof pureReducer }) {
  const [cart, dispatch] = useReducer(reducer, { items: [] });
  const add = () => dispatch({ type: "added", name: "Mug" });
  return <button onClick={add}>{cart.items.join(",") || "empty"}</button>;
}

for (const reducer of [mutatingReducer, pureReducer]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<StrictMode><CartButton reducer={reducer} /></StrictMode>));
  await act(() => container.querySelector("button")?.click()); // one click
  console.log(`${reducer.name}: ${container.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
