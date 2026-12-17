// file: examples/3.11/deploy-app/variants/secrets/plain/app/leak/Badge.tsx
"use client";

// No server-only import and no NEXT_PUBLIC_ prefix: the build does not complain.
export function Badge() {
  return <p>{`key: ${process.env.PAYMENT_KEY ?? "unset"}`}</p>;
}
