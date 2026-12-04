type Product = { sku: string; name: string };

const PRODUCTS: Product[] = [
  { sku: "tea-01", name: "Green tea" },
  { sku: "cup-02", name: "Ceramic cup" },
];

export function ProductGrid() {
  return (
    <ul>
      {PRODUCTS.map((product) => (
        <li key={product.sku}>{product.name}</li>
      ))}
    </ul>
  );
}
