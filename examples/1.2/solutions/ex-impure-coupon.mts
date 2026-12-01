// file: examples/1.2/solutions/ex-impure-coupon.mts
// Starts from examples/1.2/exercises/ex-impure-coupon.mts.
// Amounts are integer cents (minor units: Chapter 1.4).
interface Order {
  readonly id: string;
  readonly totalMinor: number;
}

interface Coupon {
  readonly code: string;
  readonly discountMinor: number;
  readonly expiresAtMs: number; // milliseconds since 1970 (Date.now(), Section 1.2.5)
}

// Pure: the time is a parameter, the input is not changed, and nothing is logged.
export function applyCoupon(order: Order, coupon: Coupon, nowMs: number): Order {
  if (nowMs >= coupon.expiresAtMs) {
    return order; // expired: nothing to change, so the same object is fine
  }
  return { ...order, totalMinor: Math.max(0, order.totalMinor - coupon.discountMinor) };
}

// The edge: the caller reads the clock and logs.
// 4102444800000 ms is 2100-01-01 UTC: the coupon has not expired yet.
const coupon: Coupon = { code: "SAVE5", discountMinor: 500, expiresAtMs: 4102444800000 };
const order: Order = { id: "A-1001", totalMinor: 5000 };
const priced = applyCoupon(order, coupon, Date.now());
if (priced !== order) {
  console.log(`log: ${coupon.code} applied to ${order.id}`);
}
console.log("input:", order.totalMinor, "result:", priced.totalMinor);
console.log("same object:", priced === order);
console.log("expired:", applyCoupon(order, coupon, coupon.expiresAtMs).totalMinor);
