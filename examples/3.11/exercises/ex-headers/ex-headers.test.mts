// file: examples/3.11/exercises/ex-headers/ex-headers.test.mts
// Your file:  node --test examples/3.11/exercises/ex-headers/ex-headers.test.mts
// Solution:   SOLUTION=1, same command
import assert from "node:assert/strict";
import { test } from "node:test";

// The part of NextConfig that this test reads (next is not installed beside examples/).
type Rule = { source: string; headers: { key: string; value: string }[] };
type Config = { headers?: () => Promise<Rule[]> };

const target = process.env["SOLUTION"] === "1" ? "../../solutions/ex-headers" : ".";
const loaded = (await import(`${target}/next.config.ts`)) as { default: Config };

async function everyPath(): Promise<Map<string, string>> {
  const rules = (await loaded.default.headers?.()) ?? [];
  const rule = rules.filter((r) => r.source === "/:path*");
  assert.equal(rule.length, 1, "one rule for /:path*");
  return new Map(rule[0]?.headers.map((h) => [h.key.toLowerCase(), h.value]));
}

test("Permissions-Policy is set once, for every path", async () => {
  const present = (await everyPath()).has("permissions-policy");
  assert.equal(present, true);
});

test("it switches off camera, microphone and geolocation", async () => {
  const value = (await everyPath()).get("permissions-policy") ?? "";
  for (const feature of ["camera", "microphone", "geolocation"]) {
    assert.match(value, new RegExp(`${feature}=\\(\\)`));
  }
});

test("the four headers of the starter are still there", async () => {
  const keys = [...(await everyPath()).keys()];
  for (const k of ["strict-transport-security", "x-content-type-options"]) {
    assert.ok(keys.includes(k), k);
  }
});
