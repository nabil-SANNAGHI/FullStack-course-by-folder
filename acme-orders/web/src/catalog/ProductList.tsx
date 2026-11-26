// file: acme-orders/web/src/catalog/ProductList.tsx
import { useProducts } from "../api/queries.ts";
import { Button } from "../ui/Button.tsx";
import { ProductCard } from "./ProductCard.tsx";
import type { Product } from "./ProductCard.tsx";

type ProductListProps = {
  onAdd?: (product: Product) => void;
};

// Reads the current tenant's catalog from the cache; four states, four outputs.
export function ProductList({ onAdd }: ProductListProps) {
  const products = useProducts();
  if (products.isPending) {
    return <p className="loading">Loading products...</p>;
  }
  if (products.isError) {
    return (
      <p role="alert">
        Could not load products: {products.error.message}{" "}
        <Button onClick={() => void products.refetch()}>Retry</Button>
      </p>
    );
  }
  if (products.data.length === 0) {
    return <p className="empty">No products yet.</p>;
  }
  return (
    <ul className="product-list">
      {products.data.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} onAdd={onAdd} />
        </li>
      ))}
    </ul>
  );
}
