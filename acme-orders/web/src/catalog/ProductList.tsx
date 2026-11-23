// file: acme-orders/web/src/catalog/ProductList.tsx
import { ProductCard } from "./ProductCard.tsx";
import type { Product } from "./ProductCard.tsx";

type ProductListProps = {
  products: readonly Product[];
  onAdd?: (product: Product) => void;
};

export function ProductList({ products, onAdd }: ProductListProps) {
  if (products.length === 0) {
    return <p className="empty">No products yet.</p>;
  }
  return (
    <ul className="product-list">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} onAdd={onAdd} />
        </li>
      ))}
    </ul>
  );
}
