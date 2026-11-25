// file: examples/2.9/broken/replace-partial.ts
import { create } from "zustand";

type CartState = { count: number; note: string };
const useCart = create<CartState>()(() => ({ count: 0, note: "" }));

// Merging a partial state is fine.
useCart.setState({ count: 1 });
// Replacing (second argument true) with a partial state would drop `note`.
useCart.setState({ count: 1 }, true);
