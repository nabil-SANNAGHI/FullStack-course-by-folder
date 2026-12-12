// file: examples/3.8/exercises/ex-legacy.mts
// Starter for the exercise "Guided: a second rewrite" (Section 3.8.13).
// Where should a request be rewritten to? null means: leave it alone.
export function rewriteTarget(pathname: string): string | null {
  if (pathname === "/old-products") return "/catalog";
  return null;
}
