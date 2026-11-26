// file: acme-orders/web/src/catalog/ProductCard.tsx
import type { Money } from "../domain/money.ts";
import { useFormatMoney } from "../tenant/TenantContext.tsx";
import { Button } from "../ui/Button.tsx";

export type Product = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly price: Money;
};

type ProductCardProps = {
  product: Product;
  onAdd?: (product: Product) => void; // no button when absent (a read-only catalog)
};

export function ProductCard({ product, onAdd }: ProductCardProps) {
  const formatMoney = useFormatMoney(); // the tenant's currency and locale
  return (
    <article className="product-card">
      <h2>{product.name}</h2>
      <p>{product.description}</p>
      <p className="price">{formatMoney(product.price)}</p>
      {onAdd !== undefined && (
        <Button variant="primary" onClick={() => onAdd(product)}>
          Add {product.name} to cart
        </Button>
      )}
    </article>
  );
}
