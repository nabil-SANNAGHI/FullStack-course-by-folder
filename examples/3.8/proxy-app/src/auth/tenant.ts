// file: examples/3.8/proxy-app/src/auth/tenant.ts
const NAME = /^[a-z][a-z0-9-]{0,30}$/;

export type Resolved = { tenant: string; rewriteTo: string | null };

// "acme.localhost:3290" -> "acme"; the bare "localhost:3290" -> null.
export function tenantFromHost(host: string | null): string | null {
  const labels = (host ?? "").split(":")[0]?.split(".") ?? [];
  const first = labels[0] ?? "";
  const ok = labels.length === 2 && labels[1] === "localhost" && NAME.test(first);
  return ok ? first : null;
}

// "/t/globex/who" -> { tenant: "globex", rewriteTo: "/who" }
export function tenantFromPath(pathname: string): Resolved | null {
  const match = /^\/t\/([^/]+)(\/.*)?$/.exec(pathname);
  const name = match?.[1] ?? "";
  if (!NAME.test(name)) return null;
  return { tenant: name, rewriteTo: match?.[2] ?? "/" };
}

// Precedence is this code's choice: host, then path prefix, then cookie, then "public".
export function resolveTenant(host: string | null, pathname: string, cookie?: string) {
  const fromHost = tenantFromHost(host);
  const fromPath = tenantFromPath(pathname);
  if (fromHost !== null) {
    return { tenant: fromHost, rewriteTo: fromPath?.rewriteTo ?? null };
  }
  if (fromPath !== null) return fromPath;
  return { tenant: cookie ?? "public", rewriteTo: null };
}
