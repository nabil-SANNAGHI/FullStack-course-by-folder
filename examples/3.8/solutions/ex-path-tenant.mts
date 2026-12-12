// file: examples/3.8/solutions/ex-path-tenant.mts
// Solution for the exercise "Challenge: the tenant in the path" (Section 3.8.13).
export type Routed = { rewriteTo: string | null; headers: Headers };

const PREFIX = /^\/t\/([a-z][a-z0-9-]{0,30})(\/.*)?$/;

export function routeTenant(pathname: string, headers: Headers): Routed {
  const out = new Headers(headers);
  const match = PREFIX.exec(pathname);
  // set() replaces any x-tenant-id the client sent (Section 3.8.5).
  out.set("x-tenant-id", match?.[1] ?? "public");
  if (match === null) return { rewriteTo: null, headers: out };
  const rest = match[2] ?? "/";
  return { rewriteTo: rest === "" ? "/" : rest, headers: out };
}
