// file: examples/3.8/exercises/ex-subdomain.mts
// Starter for the exercise "Independent: the tenant from the host" (Section 3.8.13).
// Host is the value of the Host header, for example "acme.localhost:3000".
export function tenantFromHost(host: string | null): string {
  return "public";
}
