// file: examples/3.8/solutions/ex-legacy.mts
// Solution for the exercise "Guided: a second rewrite" (Section 3.8.13).
const SKU = /^\/legacy\/([a-z0-9-]+)$/;

export function rewriteTarget(pathname: string): string | null {
  if (pathname === "/old-products") return "/catalog";
  const sku = SKU.exec(pathname)?.[1];
  return sku === undefined ? null : `/catalog/${sku}`;
}
