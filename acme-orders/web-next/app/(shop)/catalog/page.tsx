import Link from "next/link";
import { listProducts } from "../../../src/products/listProducts";

export default function CatalogPage() {
  const products = listProducts();
  return (
    <main>
      <h1>Catalog</h1>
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
