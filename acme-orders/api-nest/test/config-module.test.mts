// file: acme-orders/api-nest/test/config-module.test.mts
// @nestjs/config in CoreModule (Sections 5.6.2 to 5.6.4): the host's environment is the
// only source, a bad value stops the boot and names the variable, and nothing leaks into
// process.env between apps.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { ConfigService, getConfigToken } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import { ConfigError } from "../../server/src/config.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { CONFIG, HANDLER_TIMEOUT_MS } from "../src/tokens.mts";
import { TOKEN, tempDir } from "./helpers.mts";

const limit = { timeout: 30_000 };
const compile = (env: Record<string, string>) => Test.createTestingModule({
  imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN, ...env } }),
    DataModule.register({ adapter: "memory" }), PipelineModule],
}).compile();

// A registry of one tenant, with its own deadline or without.
const registry = (id: string, timeoutMs?: number) => ({
  TENANTS_JSON: JSON.stringify({
    tenants: { [id]: timeoutMs === undefined ? {} : { timeoutMs } },
  }),
});

test("CONFIG is the core namespace: the same frozen object", limit, async () => {
  const moduleRef = await compile({ PORT: "4001" });
  const config = moduleRef.get<{ PORT: number }>(CONFIG);
  assert.equal(config.PORT, 4001);
  assert.equal(moduleRef.get(getConfigToken("core")), config);
  assert.ok(Object.isFrozen(config));
  await moduleRef.close();
});

test("ConfigService reads a namespace by path; defaults hold", limit, async () => {
  const moduleRef = await compile({});
  const service = moduleRef.get(ConfigService);
  assert.equal(service.get("nest.handlerTimeoutMs"), 10_000);
  assert.equal(service.get("core.PORT"), 3671);
  assert.equal(service.get("tenants.tenants.t-globex.timeoutMs"), 25_000);
  assert.equal(moduleRef.get(HANDLER_TIMEOUT_MS, { strict: false }), 10_000);
  // the validated objects are frozen: a handler cannot change a tenant's settings
  assert.ok(Object.isFrozen(service.get("nest")));
  assert.ok(Object.isFrozen(service.get("tenants")));
  await moduleRef.close();
});

test("a bad value is a ConfigError at compile(); limits are exact", limit, async () => {
  // [env, the name reported, a fragment of the value that must not be in the message]
  const bad = [
    [{ HANDLER_TIMEOUT_MS: "soon" }, "HANDLER_TIMEOUT_MS", "soon"],
    [registry("acme.corp"), "tenants.acme.corp", "{"],
    [registry("t-acme", 999_999), "tenants.t-acme.timeoutMs", "999999"],
    [{ TENANTS_JSON: "not json s3cr3t" }, "TENANTS_JSON", "s3cr3t"],
    [{ TENANTS_JSON: "" }, "TENANTS_JSON", "Unexpected"],
    [{ TENANTS_JSON: '{"tenants":{"t-acme":{"timeoutMS":5}}}' }, "tenants.t-acme", "MS"],
  ] as const;
  for (const [env, name, secret] of bad) {
    await assert.rejects(compile(env), (error: unknown) => {
      assert.ok(error instanceof ConfigError);
      assert.deepEqual(error.names, [name]);
      assert.ok(!error.message.includes(secret));
      return true;
    });
  }
  // the limits are exact: the edge is accepted, one past it is not
  const accepted = [
    { HANDLER_TIMEOUT_MS: "1" }, { HANDLER_TIMEOUT_MS: "60000" },
    registry("a"), registry("a0123456789-z"), registry("a".repeat(32)),
    registry("t-acme", 1), registry("t-acme", 60_000),
  ];
  for (const env of accepted) await (await compile(env)).close();
  const refused = [
    { HANDLER_TIMEOUT_MS: "0" }, { HANDLER_TIMEOUT_MS: "60001" },
    { HANDLER_TIMEOUT_MS: "1.5" }, { HANDLER_TIMEOUT_MS: "1e3" },
    registry("a".repeat(33)), registry("1a"), registry("-a"), registry("a:b"),
    registry("A"), registry("t-acme", 0), registry("t-acme", 60_001),
  ];
  for (const env of refused) {
    await assert.rejects(compile(env), ConfigError, JSON.stringify(env));
  }
});

test("two apps, two configurations; process.env is unchanged", limit, async () => {
  const before = JSON.stringify(process.env);
  const a = await compile({ HANDLER_TIMEOUT_MS: "111" });
  const b = await compile({ HANDLER_TIMEOUT_MS: "222" });
  assert.equal(a.get(ConfigService).get("nest.handlerTimeoutMs"), 111);
  assert.equal(b.get(ConfigService).get("nest.handlerTimeoutMs"), 222);
  assert.equal(a.get(HANDLER_TIMEOUT_MS, { strict: false }), 111);
  assert.equal(JSON.stringify(process.env), before);
  await a.close();
  await b.close();
});

test("ConfigService does not fall back on process.env", limit, async () => {
  process.env["ONLY_IN_PROCESS_ENV"] = "yes"; // a marker, not a secret
  const moduleRef = await compile({});
  try {
    assert.equal(moduleRef.get(ConfigService).get("ONLY_IN_PROCESS_ENV"), undefined);
  } finally {
    delete process.env["ONLY_IN_PROCESS_ENV"];
    await moduleRef.close();
  }
});

test("a .env file in the working directory is never read", limit, async (t) => {
  const dir = path.join(await tempDir(t), "cwd");
  await mkdir(dir);
  await writeFile(path.join(dir, ".env"), "FROM_FILE=yes\n"); // a marker, not a secret
  const here = process.cwd();
  process.chdir(dir);
  try {
    const moduleRef = await compile({});
    assert.equal(moduleRef.get(ConfigService).get("FROM_FILE"), undefined);
    assert.equal(process.env["FROM_FILE"], undefined);
    await moduleRef.close();
  } finally {
    process.chdir(here);
    delete process.env["FROM_FILE"];
  }
});
