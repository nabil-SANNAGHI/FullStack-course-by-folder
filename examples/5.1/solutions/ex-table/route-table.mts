// file: examples/5.1/solutions/ex-table/route-table.mts
// Solution of exercise 4 (Section 5.1.10): the documented listRoutes() only, one
// recursion per mounted router, and a typeof test for a router below 2.3.0.
export type Entry = { path: string | RegExp; methods?: string[]; router?: Lister };
export type Lister = { stack: unknown[]; listRoutes?: () => Entry[] };

export function routeTable(router: Lister, prefix = ""): string[] {
  if (typeof router.listRoutes !== "function") return ["no listRoutes"];
  return router.listRoutes().flatMap((entry) => {
    const path = prefix + String(entry.path);
    if (entry.router) return [`mount ${path}`, ...routeTable(entry.router, path)];
    return [`${(entry.methods ?? []).join(",")} ${path}`];
  });
}
