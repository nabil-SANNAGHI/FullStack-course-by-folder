// file: acme-orders/web/src/cart/cartReducer.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Product } from "../catalog/ProductCard.tsx";
import { cartReducer, cartTotals, initialCart, isCartState } from "./cartReducer.ts";
import type { CartAction, CartState } from "./cartReducer.ts";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const mug: Product = { id: "p-100", name: "Mug", description: "", price: usd(1499) };
const lamp: Product = { id: "p-200", name: "Lamp", description: "", price: usd(4900) };

// Freezes the state and every line, so any mutation throws a TypeError.
function frozen(state: CartState): CartState {
  state.lines.forEach((line) => Object.freeze(line));
  return Object.freeze({ lines: Object.freeze(state.lines) });
}
const add = (state: CartState, product: Product) =>
  cartReducer(state, { type: "added", product });
const cart = frozen(add(add(add(initialCart, mug), lamp), mug));
const setQuantity = (productId: string, quantity: number): CartAction => ({
  type: "quantityChanged",
  productId,
  quantity,
});

test("adds a new product with quantity 1 and an existing one by incrementing", () => {
  assert.deepEqual(
    cart.lines.map((line) => [line.productId, line.quantity]),
    [["p-100", 2], ["p-200", 1]],
  );
});

test("changes a quantity without touching the state it was given", () => {
  const next = cartReducer(cart, setQuantity("p-200", 5));
  assert.equal(next.lines[1]?.quantity, 5);
  assert.equal(cart.lines[1]?.quantity, 1); // the frozen input is unchanged
  assert.equal(next.lines[0], cart.lines[0]); // untouched lines are shared
});

test("returns the same state object for a quantity outside 1-99", () => {
  for (const quantity of [0, 100, 1.5, Number.NaN]) {
    assert.equal(cartReducer(cart, setQuantity("p-100", quantity)), cart);
  }
});

test("removes a line and clears the cart", () => {
  const next = cartReducer(cart, { type: "removed", productId: "p-100" });
  assert.deepEqual(next.lines.map((line) => line.productId), ["p-200"]);
  assert.equal(cartReducer(cart, { type: "cleared" }), initialCart);
});

test("derives subtotal, tax and total; ties round half to even", () => {
  assert.deepEqual(cartTotals(cart.lines, 825), {
    subtotal: usd(7898), // 2 x 1499 + 4900
    tax: usd(652), // 651.585 cents rounds to 652
    total: usd(8550),
  });
  const tie = [{ productId: "x", name: "X", quantity: 1, unitPrice: usd(1000) }];
  assert.deepEqual(cartTotals(tie, 825)?.tax, usd(82)); // 82.5 cents: half up gives 83
  assert.equal(cartTotals([], 825), null);
});

test("refuses to total lines in different currencies", () => {
  const unitPrice = { amountMinor: 500, currency: "JPY" };
  const yen = { productId: "y", name: "Y", quantity: 1, unitPrice };
  assert.throws(() => cartTotals([...cart.lines, yen], 825), { name: "RangeError" });
});

test("refuses a subtotal outside the safe integer range, even at a zero rate", () => {
  const huge = { productId: "h", name: "H", quantity: 99, unitPrice: usd(2 ** 50) };
  assert.throws(() => cartTotals([huge], 0), { name: "RangeError" });
});

test("the guard accepts a real cart and rejects anything else", () => {
  assert.equal(isCartState(JSON.parse(JSON.stringify(cart))), true);
  assert.equal(isCartState(initialCart), true);
  const line = cart.lines[0];
  const yen = { ...line, productId: "y", unitPrice: { amountMinor: 1, currency: "JPY" } };
  const rejected: unknown[] = [
    null,
    [],
    { lines: "none" },
    { lines: [{ ...line, quantity: 0 }] },
    { lines: [{ ...line, quantity: "2" }] },
    { lines: [{ ...line, unitPrice: { amountMinor: 14.99, currency: "USD" } }] },
    { lines: [line, line] }, // two lines for one product
    { lines: [line, yen] }, // two currencies
  ];
  for (const value of rejected) assert.equal(isCartState(value), false);
});
