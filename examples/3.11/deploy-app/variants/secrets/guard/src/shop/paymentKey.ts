// file: examples/3.11/deploy-app/variants/secrets/guard/src/shop/paymentKey.ts
import "server-only";

// Only server code may import this module; the build enforces it.
export function paymentKey(): string {
  return process.env.PAYMENT_KEY ?? "unset";
}
