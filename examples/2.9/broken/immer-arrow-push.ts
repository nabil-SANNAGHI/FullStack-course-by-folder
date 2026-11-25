// file: examples/2.9/broken/immer-arrow-push.ts
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

const cartSlice = createSlice({
  name: "cart",
  initialState: { skus: [] as string[] },
  reducers: {
    // Broken: an arrow without braces returns push's result (the new length).
    added: (state, action: PayloadAction<string>) => state.skus.push(action.payload),
  },
});
const store = configureStore({ reducer: { cart: cartSlice.reducer } });
try {
  store.dispatch(cartSlice.actions.added("p1"));
} catch (error) {
  console.log(`dispatch threw: ${error instanceof Error ? error.message : error}`);
}
