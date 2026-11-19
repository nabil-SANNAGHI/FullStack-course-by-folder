// file: acme-orders/web/src/catalog/ProductList.tsx
import { ProductCard } from "./ProductCard.tsx";
import type { Product } from "./ProductCard.tsx";

type ProductListProps = {
  products: readonly Product[];
  locale: string;
  onAdd?: (product: Product) => void;
};

export function ProductList({ products, locale, onAdd }: ProductListProps) {
  if (products.length === 0) {
    return <p className="empty">No products yet.</p>;
  }
  return (
    <ul className="product-list">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} locale={locale} onAdd={onAdd} />
        </li>
      ))}
    </ul>
  );
}
