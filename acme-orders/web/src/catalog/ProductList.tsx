// file: acme-orders/web/src/catalog/ProductList.tsx
import { ProductCard } from "./ProductCard.tsx";
import type { Product } from "./ProductCard.tsx";

type ProductListProps = {
  products: readonly Product[];
  locale: string;
};

export function ProductList({ products, locale }: ProductListProps) {
  if (products.length === 0) {
    return <p className="empty">No products yet.</p>;
  }
  return (
    <ul className="product-list">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} locale={locale} />
        </li>
      ))}
    </ul>
  );
}
