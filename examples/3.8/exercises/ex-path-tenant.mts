// file: examples/3.8/exercises/ex-path-tenant.mts
// Starter for the exercise "Challenge: the tenant in the path" (Section 3.8.13).
export type Routed = { rewriteTo: string | null; headers: Headers };

// pathname: "/t/globex/who"; headers: what the client sent.
export function routeTenant(pathname: string, headers: Headers): Routed {
  return { rewriteTo: null, headers: new Headers(headers) };
}
