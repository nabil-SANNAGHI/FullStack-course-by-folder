// Starter for the exercise "Guided: pure coupon" (Section 1.2.10). Copy this file to
// examples/1.2/solutions/ex-impure-coupon.mts and fix it there.
// Amounts are integer cents (minor units: Chapter 1.4).
interface Order {
  id: string;
  totalMinor: number;
}

interface Coupon {
  readonly code: string;
  readonly discountMinor: number;
  readonly expiresAtMs: number; // milliseconds since 1970 (Date.now(), Section 1.2.5)
}

// Bug: three side effects or hidden inputs in one function.
function applyCoupon(order: Order, coupon: Coupon): Order {
  if (Date.now() >= coupon.expiresAtMs) {
    return order; // expired: hidden input, the clock
  }
  order.totalMinor = Math.max(0, order.totalMinor - coupon.discountMinor); // mutation
  console.log(`log: ${coupon.code} applied to ${order.id}`); // logging
  return order;
}

// 4102444800000 ms is 2100-01-01 UTC: the coupon has not expired yet.
const coupon: Coupon = { code: "SAVE5", discountMinor: 500, expiresAtMs: 4102444800000 };
const order: Order = { id: "A-1001", totalMinor: 5000 };
const priced = applyCoupon(order, coupon);
console.log("input:", order.totalMinor, "result:", priced.totalMinor);
console.log("same object:", priced === order);
