// file: acme-orders/web/src/catalog/ProductCard.tsx
import { formatMoney } from "../domain/money.ts";
import type { Money } from "../domain/money.ts";

export type Product = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: Money;
};

type ProductCardProps = {
  product: Product;
  locale: string;
};

export function ProductCard({ product, locale }: ProductCardProps) {
  return (
    <article className="product-card">
      <h2>{product.name}</h2>
      <p>{product.description}</p>
      <p className="price">{formatMoney(product.price, locale)}</p>
    </article>
  );
}
