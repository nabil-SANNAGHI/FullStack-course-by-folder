type Product = { sku: string; name: string };

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul>
      {products.map((product) => (
        <li key={product.sku}>{product.name}</li>
      ))}
    </ul>
  );
}
