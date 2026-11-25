// file: examples/2.9/immer-mutate-and-return.ts
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

type CartState = { note: string };
const initialState: CartState = { note: "" };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    // Broken: changes the draft AND returns a new object.
    noteChanged(state, action: PayloadAction<string>) {
      state.note = action.payload;
      return { ...state, note: action.payload.trim() };
    },
    // Fixed: do one or the other. Here: only change the draft.
    noteChangedFixed(state, action: PayloadAction<string>) {
      state.note = action.payload.trim();
    },
  },
});
const { noteChanged, noteChangedFixed } = cartSlice.actions;
const store = configureStore({ reducer: { cart: cartSlice.reducer } });

try {
  store.dispatch(noteChanged(" ring twice ")); // the error comes out of dispatch
} catch (error) {
  console.log(`dispatch threw: ${error instanceof Error ? error.message : error}`);
}
console.log(`state after the throw: ${JSON.stringify(store.getState().cart)}`);
store.dispatch(noteChangedFixed(" ring twice "));
console.log(`fixed: ${JSON.stringify(store.getState().cart)}`);
