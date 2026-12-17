"use client";

import { paymentKey } from "../../src/shop/paymentKey";

export function Badge() {
  return <p>{`key: ${paymentKey()}`}</p>;
}
