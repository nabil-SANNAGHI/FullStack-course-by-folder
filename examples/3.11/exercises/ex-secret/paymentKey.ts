// file: examples/3.11/exercises/ex-secret/paymentKey.ts
// Starter. run-all.sh copies it to src/shop/paymentKey.ts of deploy-app, next to a
// Client Component (app/leak/Badge.tsx) that imports it. Change this file by one line
// so that `npm run build` fails (Section 3.11.5).
export function paymentKey(): string {
  return process.env.PAYMENT_KEY ?? "unset";
}
