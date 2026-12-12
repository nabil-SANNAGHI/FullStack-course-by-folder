// file: examples/3.8/solutions/ex-matcher.mts
// Solution for the exercise "Guided: skip requests that carry the key" (Section 3.8.13).
export type Matcher = {
  source: string;
  missing?: { type: "header"; key: string }[];
};

export const config: { matcher: Matcher[] } = {
  matcher: [
    {
      source: "/api/orders/:path*",
      missing: [{ type: "header", key: "idempotency-key" }],
    },
  ],
};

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
