// file: examples/2.9/cart-store-contract.test.ts
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { createExternalStore } from "./external-store.ts";
import {
  cartReducer,
  initialCart,
  selectCount,
  useCartStore,
  type CartAction,
  type CartState,
} from "./zustand-cart-store.ts";

// What both stores must offer; the tests below never look past it.
type CartStoreLike = {
  getState: () => CartState;
  dispatch: (action: CartAction) => void;
  subscribe: (listener: () => void) => () => void;
};

const handWritten = (): CartStoreLike => {
  const store = createExternalStore(initialCart); // Section 2.9.3, new per test
  return {
    getState: store.getState,
    dispatch: (action) => store.setState(cartReducer(store.getState(), action)),
    subscribe: store.subscribe,
  };
};
const zustand = (): CartStoreLike => ({
  getState: useCartStore.getState,
  dispatch: (action) => useCartStore.getState().dispatch(action),
  subscribe: useCartStore.subscribe,
});

const lamp: CartAction = { type: "added", sku: "LAMP-01", priceCents: 4999 };

const implementations = [["hand-written", handWritten], ["zustand", zustand]] as const;
for (const [name, make] of implementations) {
  describe(`${name} cart store`, () => {
    let cart: CartStoreLike;
    beforeEach(() => {
      // The Zustand store is a module singleton: put back its initial state.
      useCartStore.setState(useCartStore.getInitialState(), true);
      cart = make();
    });

    test("adding the same sku twice raises its quantity", () => {
      cart.dispatch(lamp);
      cart.dispatch(lamp);
      assert.equal(selectCount(cart.getState()), 2);
      assert.equal(cart.getState().lines.length, 1);
    });

    test("a rejected quantity keeps the same state object", () => {
      cart.dispatch(lamp);
      const before = cart.getState();
      cart.dispatch({ type: "quantitySet", sku: "LAMP-01", quantity: 0 });
      assert.equal(cart.getState(), before);
    });

    test("listeners run once per change and not for rejected actions", () => {
      let calls = 0;
      const unsubscribe = cart.subscribe(() => {
        calls += 1;
      });
      cart.dispatch(lamp);
      cart.dispatch({ type: "quantitySet", sku: "LAMP-01", quantity: 500 });
      cart.dispatch({ type: "noteChanged", note: "gift" });
      unsubscribe();
      cart.dispatch(lamp);
      assert.equal(calls, 2);
    });
  });
}
