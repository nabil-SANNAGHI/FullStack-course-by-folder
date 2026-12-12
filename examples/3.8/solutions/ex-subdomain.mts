// file: examples/3.8/solutions/ex-subdomain.mts
// Solution for the exercise "Independent: the tenant from the host" (Section 3.8.13).
const NAME = /^[a-z][a-z0-9-]{0,30}$/;

export function tenantFromHost(host: string | null): string {
  if (host === null) return "public";
  const name = host.toLowerCase().replace(/:\d+$/, "");
  const labels = name.split(".");
  const [tenant, ...rest] = labels;
  const ok = rest.length === 1 && rest[0] === "localhost";
  return ok && tenant !== undefined && NAME.test(tenant) ? tenant : "public";
}
