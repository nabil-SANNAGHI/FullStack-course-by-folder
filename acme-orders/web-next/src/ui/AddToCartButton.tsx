"use client";

import { useState } from "react";

export function AddToCartButton({ sku }: { sku: string }) {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      {`Add ${sku} to cart (${count})`}
    </button>
  );
}
