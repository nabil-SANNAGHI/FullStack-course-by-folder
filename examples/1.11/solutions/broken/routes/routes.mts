// file: examples/1.11/exercises/ex-route-table/routes.mts
// Starter for Challenge 2 (Section 1.11.11). Both functions return what they were given,
// but their types forget every name and every path.
export function defineRoutes(
  routes: Record<string, string>,
): Record<string, string> {
  return routes;
}

// The navigation bar: the page names it shows and the one that starts highlighted.
export function menu(
  names: string[],
  active: string,
): { names: string[]; active: string } {
  return { names, active };
}
