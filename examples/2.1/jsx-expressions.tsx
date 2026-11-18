// file: examples/2.1/jsx-expressions.tsx
import { renderToStaticMarkup } from "react-dom/server";

type Product = { sku: string; name: string; stock: number };

function StockLine({ product }: { product: Product }) {
  return (
    <li>
      {product.name.toUpperCase()}: {product.stock > 0 ? "in stock" : "sold out"}
    </li>
  );
}

function Catalog({ products }: { products: Product[] }) {
  return (
    <div>
      {products.length && <p>{products.length} products</p>}
      <ul>
        {products.map((product) => (
          <StockLine key={product.sku} product={product} />
        ))}
      </ul>
    </div>
  );
}

function ProductCount({ count }: { count: number }) {
  return <div>{count > 0 && <p>{count} products</p>}</div>;
}

const products: Product[] = [
  { sku: "MUG-1", name: "Mug", stock: 3 },
  { sku: "TEE-2", name: "T-shirt", stock: 0 },
];

console.log(renderToStaticMarkup(<Catalog products={products} />));
console.log(renderToStaticMarkup(<Catalog products={[]} />));
console.log(renderToStaticMarkup(<ProductCount count={0} />));
