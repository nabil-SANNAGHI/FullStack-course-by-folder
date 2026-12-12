// file: examples/3.8/exercises/ex-matcher.mts
// Starter for the exercise "Guided: skip requests that carry the key" (Section 3.8.13).
export type Matcher = {
  source: string;
  missing?: { type: "header"; key: string }[];
};

// Proxy should run for /api/orders and everything below it ...
export const config: { matcher: Matcher[] } = {
  matcher: [{ source: "/api/orders" }],
};

// A small model of the matcher, enough for this exercise: a source that ends in
// "/:path*" covers the path and everything below it; "missing" lists headers that
// must be absent. The real matcher is Next.js code (Section 3.8.3); this is a model.
export function runsProxy(
  matcher: Matcher[],
  pathname: string,
  headers: Record<string, string>,
): boolean {
  const names = Object.keys(headers).map((name) => name.toLowerCase());
  return matcher.some((entry) => {
    const base = entry.source.replace(/\/:path\*$/, "");
    const wide = base !== entry.source;
    const hit = pathname === base || (wide && pathname.startsWith(`${base}/`));
    return hit && (entry.missing ?? []).every((m) => !names.includes(m.key));
  });
}
