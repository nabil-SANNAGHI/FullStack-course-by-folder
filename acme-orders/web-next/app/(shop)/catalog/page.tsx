import Link from "next/link";
import { loadShopData } from "../../../src/shop/loadShopData";

export default async function CatalogPage() {
  const { products, cartCount } = await loadShopData();
  return (
    <main>
      <h1>Catalog</h1>
      <p data-cart-count={cartCount}>Cart: {cartCount}</p>
      <ul>
        {products.map((product) => (
          <li key={product.sku}>
            <Link href={`/catalog/${product.sku}`}>{product.name}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
