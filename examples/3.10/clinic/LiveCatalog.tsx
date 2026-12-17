// file: examples/3.10/clinic/LiveCatalog.tsx
"use client";

import { useState } from "react";
import type { ProductDto } from "../api/products";
import { singleFlight } from "../perf/singleFlight";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// One request for all clicks made while it is in flight (Section 3.10.11).
const loadProducts = singleFlight(async () => {
  const response = await fetch("/api/products");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return ((await response.json()) as { products: ProductDto[] }).products;
});

// Starts from what the server rendered; the button asks the route for the current list.
export function LiveCatalog({ initial }: { initial: ProductDto[] }) {
  const [products, setProducts] = useState(initial);
  const [note, setNote] = useState("");

  async function refresh() {
    setNote("Loading...");
    try {
      const list = await loadProducts();
      setProducts(list);
      setNote(`Updated: ${list.length} products`);
    } catch {
      setNote("Could not refresh prices.");
    }
  }

  return (
    <section aria-label="Live prices">
      <h2>Live prices</h2>
      <table>
        <tbody data-live-count={products.length}>
          {products.map((product) => (
            <tr key={product.sku}>
              <td>{product.name}</td>
              <td>{money.format(product.priceCents / 100)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={refresh}>Refresh prices</button>
      <p role="status">{note}</p>
    </section>
  );
}
