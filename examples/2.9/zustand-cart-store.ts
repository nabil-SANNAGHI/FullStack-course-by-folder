// file: examples/2.9/zustand-cart-store.ts
import { create } from "zustand";

export type Line = { sku: string; priceCents: number; quantity: number };
export type CartState = { lines: Line[]; note: string };
export type CartAction =
  | { type: "added"; sku: string; priceCents: number }
  | { type: "quantitySet"; sku: string; quantity: number }
  | { type: "noteChanged"; note: string };
export const MAX_QUANTITY = 99;
export const initialCart: CartState = { lines: [], note: "" };

// The pure core (Section 2.3.4): returning `state` itself means "nothing changed".
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added": {
      if (state.lines.some((l) => l.sku === action.sku)) {
        const lines = state.lines.map((l) =>
          l.sku === action.sku ? { ...l, quantity: l.quantity + 1 } : l,
        );
        return { ...state, lines };
      }
      const line = { sku: action.sku, priceCents: action.priceCents, quantity: 1 };
      return { ...state, lines: [...state.lines, line] };
    }
    case "quantitySet": {
      const valid = Number.isInteger(action.quantity) && action.quantity >= 1;
      if (!valid || action.quantity > MAX_QUANTITY) return state; // rejected
      const lines = state.lines.map((l) =>
        l.sku === action.sku ? { ...l, quantity: action.quantity } : l,
      );
      return { ...state, lines };
    }
    case "noteChanged":
      return { ...state, note: action.note };
  }
}

export type CartStore = CartState & { dispatch: (action: CartAction) => void };

// One store for the page. set(fn) merges what the reducer returns; when the reducer
// returns the same object, Object.is sees no change and no listener runs.
export const useCartStore = create<CartStore>()((set) => ({
  ...initialCart,
  dispatch: (action) => set((s) => cartReducer(s, action)),
}));

export const selectCount = (s: CartState) =>
  s.lines.reduce((n, l) => n + l.quantity, 0);
