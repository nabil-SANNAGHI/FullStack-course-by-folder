// file: examples/3.8/exercises/ex-writes.mts
// Starter for the exercise "Independent: every write needs a key" (Section 3.8.13).
const WRITES = new Set(["POST", "PUT", "PATCH"]);

// Fail fast: a write to /api/orders without a key is refused before the handler runs.
export function rejectsWrite(method: string, pathname: string, hasKey: boolean): boolean {
  const orders = pathname === "/api/orders" || pathname.startsWith("/api/orders/");
  return orders && WRITES.has(method) && !hasKey;
}
