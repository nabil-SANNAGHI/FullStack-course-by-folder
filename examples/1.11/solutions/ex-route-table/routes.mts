// file: examples/1.11/solutions/ex-route-table/routes.mts
export function defineRoutes<const R extends Record<string, string>>(routes: R): R {
  return routes;
}

export function menu<Name extends string>(
  names: readonly Name[],
  active: NoInfer<Name>,
): { names: readonly Name[]; active: Name } {
  return { names, active };
}
