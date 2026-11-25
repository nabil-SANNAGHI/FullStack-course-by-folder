// file: examples/2.9/rtk-counter.ts
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

type CartState = { skus: string[] };
const initialState: CartState = { skus: [] };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    // Runs inside Immer: `state` is a draft, so push records a change, not a mutation.
    added(state, action: PayloadAction<string>) {
      state.skus.push(action.payload);
    },
    cleared() {
      return initialState; // or return a new value (and touch nothing)
    },
  },
});
const { added, cleared } = cartSlice.actions;

const store = configureStore({ reducer: { cart: cartSlice.reducer } });

const before = store.getState();
for (const action of [added("p1"), added("p2"), cleared()]) {
  store.dispatch(action);
  console.log(action, "->", store.getState());
}
console.log(`old state unchanged: ${JSON.stringify(before)}`);

// What if code outside a reducer mutates the state? It is frozen.
store.dispatch(added("p1"));
store.dispatch(added("p2"));
const { skus } = store.getState().cart;
console.log(`frozen: ${Object.isFrozen(skus)}`);
try {
  skus.push("p3");
} catch (error) {
  console.log(String(error)); // the error from the frozen array
}
