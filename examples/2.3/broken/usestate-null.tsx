// file: examples/2.3/broken/usestate-null.tsx
import { useState } from "react";

type Order = { id: string; totalCents: number };

export function OrderBanner() {
  const [order, setOrder] = useState(null); // inferred type: null, forever
  function handleLoad() {
    setOrder({ id: "A-1001", totalCents: 4200 });
  }
  return <button onClick={handleLoad}>{order === null ? "Load order" : "Loaded"}</button>;
}

export function FixedOrderBanner() {
  const [order, setOrder] = useState<Order | null>(null);
  function handleLoad() {
    setOrder({ id: "A-1001", totalCents: 4200 });
  }
  return <button onClick={handleLoad}>{order === null ? "Load order" : order.id}</button>;
}
