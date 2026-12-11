// file: examples/3.7/bff/pages/direct/page.tsx
import { getCatalog } from "@/src/catalog";

export default async function Direct() {
  const products = await getCatalog();
  return <p>direct call: {products.length} products</p>;
}
