// file: examples/3.9/solutions/ex-twitter.mts
// Solution of the exercise "Guided: a card for X" (Section 3.9.13).
export type Product = { sku: string; name: string; priceCents: number };
export type Meta = {
  title: string;
  description?: string;
  twitter?: { card: string; title: string; description: string };
};

// A pure copy of the lab's productMetadata (Section 3.9.10), without the Open Graph part.
export function productMetadata(product: Product | undefined): Meta {
  if (product === undefined) return { title: "Not found" };
  const description = `Buy ${product.name} for ${product.priceCents} cents.`;
  return {
    title: product.name,
    description,
    twitter: { card: "summary_large_image", title: product.name, description },
  };
}
