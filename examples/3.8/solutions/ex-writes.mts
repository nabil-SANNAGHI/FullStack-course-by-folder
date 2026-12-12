// file: examples/3.8/solutions/ex-writes.mts
// Solution for the exercise "Independent: every write needs a key" (Section 3.8.13).
// OPTIONS is a CORS preflight (Chapter 8.4): it carries no key and writes nothing.
const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function rejectsWrite(method: string, pathname: string, hasKey: boolean): boolean {
  const orders = pathname === "/api/orders" || pathname.startsWith("/api/orders/");
  return orders && WRITES.has(method) && !hasKey;
}
