// file: examples/5.6/exercises/ex-body-limit/check-body-limit.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-body-limit.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./body-limit.mts");
const { as, withSettings } = await load<Exercise>(import.meta.dirname, "body-limit.mjs");

const base = {
  defaults: { timeoutMs: 10_000, bodyLimit: 1000 },
  tenants: {
    "t-initech": {},
    "t-acme": { bodyLimit: 2000 },
    "t-globex": { bodyLimit: 5000 },
  },
};
type Settings = { bodyLimit(): number; accepts(n: number): boolean };
const limitOf = (tenant: string | undefined) => withSettings(base, (s: Settings) =>
  tenant === undefined ? s.bodyLimit() : as(tenant, () => s.bodyLimit()));
async function refusal(raw: unknown): Promise<string> {
  try {
    await withSettings(raw, () => "booted");
    return "booted";
  } catch (error) {
    return (error as Error).message;
  }
}
const withTenants = (tenants: unknown, defaults: object = base.defaults) =>
  ({ defaults, tenants });

await test("a public route (no tenant) gets the default", async () =>
  (await limitOf(undefined)) === 1000);
await test("a tenant without an override gets the default", async () =>
  (await limitOf("t-initech")) === 1000);
await test("a tenant with an override gets its own value", async () =>
  (await limitOf("t-acme")) === 2000 && (await limitOf("t-globex")) === 5000);
await test("a tenant that is not in the registry throws, whatever its name", async () => {
  const unknown = async (id: string) => {
    try {
      await limitOf(id);
      return "no error";
    } catch (error) {
      return (error as Error).message;
    }
  };
  return (await unknown("t-other")) === "unknown tenant t-other"
    && (await unknown("constructor")) === "unknown tenant constructor";
});
await test("accepts() uses the tenant's limit, and the limit itself fits", async () =>
  withSettings(base, (s: Settings) =>
    as("t-globex", () => s.accepts(5000) && !s.accepts(5001))
      && as("t-initech", () => s.accepts(1000) && !s.accepts(1001))));
await test("a bodyLimit of 0, 1.5, 10 MiB + 1 or none fails, naming its path", async () =>
  (await refusal(withTenants({ "t-acme": { bodyLimit: 0 } })))
    === "invalid configuration: tenants.t-acme.bodyLimit"
    && (await refusal(withTenants({ "t-acme": { bodyLimit: 1.5 } })))
      === "invalid configuration: tenants.t-acme.bodyLimit"
    && (await refusal(withTenants({}, { timeoutMs: 1, bodyLimit: 10_485_761 })))
      === "invalid configuration: defaults.bodyLimit"
    && (await refusal(withTenants({}, { timeoutMs: 1 })))
      === "invalid configuration: defaults.bodyLimit");
await test("two bad values are both named, in the order of the schema", async () =>
  (await refusal(withTenants({ "t-acme": { bodyLimit: 0 } },
    { timeoutMs: 1, bodyLimit: 0 })))
    === "invalid configuration: defaults.bodyLimit, tenants.t-acme.bodyLimit");
await test("the bounds 1 and 10_485_760 boot", async () =>
  (await refusal(withTenants({ "t-acme": { bodyLimit: 1 } }))) === "booted"
    && (await refusal(withTenants({ "t-acme": { bodyLimit: 10_485_760 } })))
      === "booted");
// The rules the starter already had: the id and the timeout (Section 5.6.9).
const ok = (id: string) => refusal(withTenants({ [id]: {} }));
await test("tenant ids: 1 to 32 characters of a-z, 0-9 and dashes, letter first",
  async () => (await ok("a")) === "booted" && (await ok("a9")) === "booted"
    && (await ok(`a${"b".repeat(31)}`)) === "booted"
    && (await ok(`a${"b".repeat(32)}`)).startsWith("invalid configuration")
    && (await ok("acme.corp")) === "invalid configuration: tenants.acme.corp"
    && (await ok("9acme")).startsWith("invalid configuration"));
await test("timeoutMs stays 1 to 60_000 and is named when out of range", async () => {
  const at = (timeoutMs: number) => refusal({ ...base, defaults: { ...base.defaults,
    timeoutMs } });
  return (await at(1)) === "booted" && (await at(60_000)) === "booted"
    && (await at(0)) === "invalid configuration: defaults.timeoutMs"
    && (await at(60_001)) === "invalid configuration: defaults.timeoutMs";
});
finish(
  "the body limit is validated at boot and resolved per tenant",
  "ex-body-limit: add bodyLimit to the schema and resolve it per tenant",
);
