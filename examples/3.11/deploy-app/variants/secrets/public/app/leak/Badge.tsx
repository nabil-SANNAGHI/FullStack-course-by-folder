"use client";

// The prefix tells the build to copy the value into the browser bundle.
export function Badge() {
  return <p>{`key: ${process.env.NEXT_PUBLIC_PAYMENT_KEY ?? "unset"}`}</p>;
}
