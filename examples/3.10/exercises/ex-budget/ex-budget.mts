// file: examples/3.10/exercises/ex-budget/ex-budget.mts
// Starter for the exercise "Independent: a budget test for /cart" (Section 3.10.13).
// `routeBytes` fetches `base + path`, collects the /_next/static script files its HTML
// names and returns their summed raw bytes, read from `<appDir>/.next/` (as budget.mjs
// does, Section 3.10.4). `withinBudget` says whether the bytes fit the limit.
export async function routeBytes(
  base: string,
  path: string,
  appDir: string,
): Promise<number> {
  void [base, path, appDir];
  return 0;
}

export function withinBudget(bytes: number, limit: number): boolean {
  void [bytes, limit];
  return true;
}
