// file: examples/2.9/rtk-cart.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Provider, useDispatch, useSelector } from "react-redux";
import { added, makeStore, quantityChanged, selectLineCount } from "./rtk-cart-slice.ts";
import type { AppDispatch, RootState } from "./rtk-cart-slice.ts";

// Typed hooks, made once (react-redux 9.1+): no type annotations at each call.
const useAppSelector = useSelector.withTypes<RootState>();
const useAppDispatch = useDispatch.withTypes<AppDispatch>();

const renders = { badge: 0, button: 0 }; // demo only
function CartBadge() {
  renders.badge += 1;
  return <output>Lines: {useAppSelector(selectLineCount)}</output>;
}
function AddLampButton() {
  renders.button += 1;
  const dispatch = useAppDispatch(); // stable for the store's lifetime
  const add = () => dispatch(added({ sku: "LAMP-01", priceCents: 900 }));
  return <button onClick={add}>Add lamp</button>;
}

const store = makeStore();
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <Provider store={store}>
      <CartBadge />
      <AddLampButton />
    </Provider>,
  ),
);
const click = () => act(() => container.querySelector("button")?.click());
await click(); // a new line: the count changes
await click(); // same line, quantity 2: the count stays 1
const before = store.getState();
await act(() => store.dispatch(quantityChanged({ sku: "LAMP-01", quantity: 500 })));
console.log(`rejected change kept the same state: ${store.getState() === before}`);
console.log(`screen: ${container.textContent}`);
console.log(`lines: ${JSON.stringify(store.getState().cart.lines)}`);
console.log(`renders: badge ${renders.badge}, button ${renders.button}`);
await act(() => root.unmount());
await cleanup();
