"use client";

import { useState } from "react";
import type { ProductDto } from "../api/products";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// Stands in for slow work: it holds the main thread for `ms` milliseconds.
function busy(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    // spin
  }
}

// Resolves after the next frame is painted (rAF runs before it, the timeout after).
const afterPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

// Starts from what the server rendered; the button asks the route for the current list.
export function LiveCatalog({ initial }: { initial: ProductDto[] }) {
  const [products, setProducts] = useState(initial);
  const [note, setNote] = useState("");

  async function refresh() {
    setNote("Loading...");
    await afterPaint();
    busy(300);
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { products: ProductDto[] };
      setProducts(body.products);
      setNote(`Updated: ${body.products.length} products`);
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
