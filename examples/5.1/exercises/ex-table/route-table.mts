// file: examples/5.1/exercises/ex-table/route-table.mts
// Exercise 4 (Section 5.1.10): routeTable(router) returns one line per route of an
// Express app's router, nested routers included. A mounted router gives the line
// `mount <path>` and then its own lines, each path starting with the mount path. A
// route gives `<METHODS> <path>`: the methods listRoutes() reports joined by "," (for
// example `GET,HEAD /health`). A router with no listRoutes function (router below
// 2.3.0) gives the single line `no listRoutes`. Today it returns no lines.
export type Entry = { path: string | RegExp; methods?: string[]; router?: Lister };
export type Lister = { stack: unknown[]; listRoutes?: () => Entry[] };

export function routeTable(router: Lister, prefix = ""): string[] {
  void router;
  void prefix;
  return [];
}
