// file: examples/2.9/rtk-cart-slice.ts
import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Line = { sku: string; priceCents: number; quantity: number };
export type CartState = { lines: Line[]; note: string };
export const MAX_QUANTITY = 99;
const initialState: CartState = { lines: [], note: "" };

// The same rules as Section 2.9.4's cartReducer, written as Immer "mutations".
export const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    added(state, action: PayloadAction<{ sku: string; priceCents: number }>) {
      const line = state.lines.find((l) => l.sku === action.payload.sku);
      if (line) line.quantity += 1; // only this line is copied; the rest are shared
      else state.lines.push({ ...action.payload, quantity: 1 });
    },
    quantityChanged(state, action: PayloadAction<{ sku: string; quantity: number }>) {
      const { sku, quantity } = action.payload;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return;
      const line = state.lines.find((l) => l.sku === sku);
      if (line) line.quantity = quantity;
    },
    noteChanged(state, action: PayloadAction<string>) {
      state.note = action.payload;
    },
  },
  selectors: {
    selectLineCount: (cart) => cart.lines.length,
    selectItemCount: (cart) => cart.lines.reduce((n, l) => n + l.quantity, 0),
  },
});

export const { added, quantityChanged, noteChanged } = cartSlice.actions;
export const { selectLineCount, selectItemCount } = cartSlice.selectors;

// A factory, so every test and demo gets a fresh store.
export const makeStore = () => configureStore({ reducer: { cart: cartSlice.reducer } });
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
