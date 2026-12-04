import { ProductGrid } from "./_components/ProductGrid";

const PRODUCTS = [
  { sku: "tea-01", name: "Green tea" },
  { sku: "cup-02", name: "Ceramic cup" },
];

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const shown = category
    ? PRODUCTS.filter((product) => product.sku.startsWith(category))
    : PRODUCTS;
  return (
    <>
      <h1>{`Catalog${category ? ` — ${category}` : ""}`}</h1>
      <ProductGrid products={shown} />
    </>
  );
}
