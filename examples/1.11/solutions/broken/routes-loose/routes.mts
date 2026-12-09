// file: examples/1.11/solutions/broken/routes-loose/routes.mts (solution minus NoInfer)
export function defineRoutes<const R extends Record<string, string>>(routes: R): R {
  return routes;
}

export function menu<Name extends string>(
  names: readonly Name[],
  active: Name,
): { names: readonly Name[]; active: Name } {
  return { names, active };
}
