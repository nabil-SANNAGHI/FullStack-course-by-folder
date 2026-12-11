import { Suspense } from "react";
import Link from "next/link";
import { getCartCount } from "../../../src/shop/getCartCount";
import { getCatalog } from "../../../src/shop/getCatalog";
import { AddToCartForm } from "./_components/AddToCartForm";

async function CartCount() {
  const cartCount = await getCartCount();
  return <p data-cart-count={cartCount}>Cart: {cartCount}</p>;
}

export default async function CatalogPage() {
  const products = await getCatalog();
  return (
    <main>
      <h1>Catalog</h1>
      <Suspense fallback={<p>Cart: ...</p>}>
        <CartCount />
      </Suspense>
      <ul>
        {products.map((product) => (
          <li key={product.sku}>
            <Link href={`/catalog/${product.sku}`}>{product.name}</Link>
          </li>
        ))}
      </ul>
      <AddToCartForm products={products} />
    </main>
  );
}
