// file: examples/3.11/solutions/ex-secret/paymentKey.ts
import "server-only";

export function paymentKey(): string {
  return process.env.PAYMENT_KEY ?? "unset";
}
