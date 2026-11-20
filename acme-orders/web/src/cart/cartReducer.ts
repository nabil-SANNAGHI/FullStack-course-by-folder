// file: acme-orders/web/src/cart/cartReducer.ts
import type { Product } from "../catalog/ProductCard.tsx";
import { taxOf } from "../domain/money.ts";
import type { Money } from "../domain/money.ts";
import type { CartLine } from "./CartLines.tsx";

export type CartState = { readonly lines: readonly CartLine[] };
export const initialCart: CartState = { lines: [] };

export type CartAction =
  | { type: "added"; product: Product }
  | { type: "quantityChanged"; productId: string; quantity: number }
  | { type: "removed"; productId: string }
  | { type: "cleared" };

export const MAX_QUANTITY = 99;

// Pure: same state and action in, same new state out. A broken rule (an unknown line,
// a quantity outside 1-99) returns the same state object, so React skips the render.
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added": {
      const { product } = action;
      const existing = state.lines.find((line) => line.productId === product.id);
      if (existing !== undefined) {
        return withQuantity(state, product.id, existing.quantity + 1);
      }
      const line: CartLine = {
        productId: product.id,
        name: product.name,
        quantity: 1,
        unitPrice: product.price,
      };
      return { lines: [...state.lines, line] };
    }
    case "quantityChanged":
      return withQuantity(state, action.productId, action.quantity);
    case "removed": {
      const lines = state.lines.filter((line) => line.productId !== action.productId);
      return lines.length === state.lines.length ? state : { lines };
    }
    case "cleared":
      return state.lines.length === 0 ? state : initialCart;
    default: {
      const unhandled: never = action; // a missing case above is a compile error here
      throw new Error(`unknown action: ${JSON.stringify(unhandled)}`);
    }
  }
}

function withQuantity(state: CartState, productId: string, quantity: number): CartState {
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
  const known = state.lines.some((line) => line.productId === productId);
  if (!valid || !known) return state;
  return {
    lines: state.lines.map((line) =>
      line.productId === productId ? { ...line, quantity } : line,
    ),
  };
}

export type CartTotals = {
  readonly subtotal: Money;
  readonly tax: Money;
  readonly total: Money;
};

// Derived from the lines on every call; never stored in state. Rounding policy: tax is
// computed once, on the subtotal, in integer minor units, rounded half to even.
export function cartTotals(lines: readonly CartLine[], taxRateBps: number) {
  const currency = lines[0]?.unitPrice.currency;
  if (currency === undefined) return null; // an empty cart has no currency to total in
  let subtotalMinor = 0;
  for (const line of lines) {
    if (line.unitPrice.currency !== currency) {
      throw new RangeError(`mixed currencies: ${currency}, ${line.unitPrice.currency}`);
    }
    subtotalMinor += line.unitPrice.amountMinor * line.quantity;
  }
  if (!Number.isSafeInteger(subtotalMinor)) {
    throw new RangeError(`subtotal is not a safe integer: ${subtotalMinor}`);
  }
  const subtotal: Money = { amountMinor: subtotalMinor, currency };
  const tax = taxOf(subtotal, taxRateBps); // throws RangeError past the safe range
  const total: Money = { amountMinor: subtotalMinor + tax.amountMinor, currency };
  return { subtotal, tax, total } satisfies CartTotals;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isCartLine(value: unknown): value is CartLine {
  if (!isRecord(value) || !isRecord(value.unitPrice)) return false;
  const { productId, name, quantity, unitPrice } = value;
  return (
    typeof productId === "string" &&
    typeof name === "string" &&
    typeof quantity === "number" &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= MAX_QUANTITY &&
    Number.isSafeInteger(unitPrice.amountMinor) &&
    typeof unitPrice.currency === "string"
  );
}

// A type guard for data from outside the program, such as localStorage. Types are
// erased at run time, so the shape and the reducer's rules are checked by hand: valid
// lines, one line per product, and one currency (cartTotals throws on a mix).
export function isCartState(value: unknown): value is CartState {
  if (!isRecord(value) || !Array.isArray(value.lines)) return false;
  const lines: unknown[] = value.lines;
  if (!lines.every(isCartLine)) return false;
  const ids = new Set(lines.map((line) => line.productId));
  const currencies = new Set(lines.map((line) => line.unitPrice.currency));
  return ids.size === lines.length && currencies.size <= 1;
}
