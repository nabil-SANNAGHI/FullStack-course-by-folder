// file: examples/5.6/exercises/ex-tenant-id/check-tenant-id.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-tenant-id.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./tenant-id.mts");
const { boot } = await load<Exercise>(import.meta.dirname, "tenant-id.mjs");

async function refusal(raw: Record<string, string | undefined>): Promise<string> {
  try {
    await boot(raw);
    return "booted";
  } catch (error) {
    return (error as Error).message;
  }
}
const refused = "invalid configuration: TENANT_ID";

await test("a good id boots and arrives as a frozen { id }", async () => {
  const cfg = await boot({ TENANT_ID: "t-acme", OTHER: "x" });
  return cfg.id === "t-acme" && Object.isFrozen(cfg);
});
await test("the shortest (1), the longest (32), digits and dashes boot", async () =>
  (await boot({ TENANT_ID: "a" })).id === "a"
    && (await boot({ TENANT_ID: `a${"b".repeat(31)}` })).id.length === 32
    && (await boot({ TENANT_ID: "a0123456789-z" })).id === "a0123456789-z");
await test("a dotted, path-like or upper-case id fails the boot", async () =>
  (await refusal({ TENANT_ID: "acme.corp" })) === refused
    && (await refusal({ TENANT_ID: "../etc" })) === refused
    && (await refusal({ TENANT_ID: "T-ACME" })) === refused
    && (await refusal({ TENANT_ID: "Acme" })) === refused);
await test("an empty, too long, digit-first or missing id fails the boot", async () =>
  (await refusal({ TENANT_ID: "" })) === refused
    && (await refusal({ TENANT_ID: `a${"b".repeat(32)}` })) === refused
    && (await refusal({ TENANT_ID: "1acme" })) === refused
    && (await refusal({})) === refused);
await test("the message names the key and never the value", async () =>
  !(await refusal({ TENANT_ID: "secret.id" })).includes("secret"));
finish(
  "a bad tenant id stops the boot, naming TENANT_ID only",
  "ex-tenant-id: a Zod schema on TENANT_ID that fails the boot",
);
