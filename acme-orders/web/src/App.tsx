// file: acme-orders/web/src/App.tsx
import { Cart } from "./cart/Cart.tsx";
import type { Product } from "./catalog/ProductCard.tsx";

// Static data for now; Chapter 2.6 loads products from an API.
const products: readonly Product[] = [
  {
    id: "p-100",
    name: "Stoneware mug",
    description: "350 ml, dishwasher safe.",
    price: { amountMinor: 1499, currency: "USD" },
  },
  {
    id: "p-200",
    name: "Desk lamp",
    description: "Warm LED, 3 brightness levels.",
    price: { amountMinor: 4900, currency: "USD" },
  },
];

export function App() {
  return (
    <>
      <header>
        <h1>Acme Orders</h1>
      </header>
      <main>
        <Cart tenantId="acme-demo" products={products} locale="en-US" taxRateBps={825} />
      </main>
    </>
  );
}
