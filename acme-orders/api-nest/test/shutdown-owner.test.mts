// file: acme-orders/api-nest/test/shutdown-owner.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { DynamicModule } from "@nestjs/common";
import { ObservabilityModule } from "../src/observability/observability.module.mts";
import { StartupLog } from "../src/startup/startup-log.service.mts";
import { startHosted } from "./hosted-helpers.mts";
import { rowsLogger } from "./helpers.mts";

const limit = { timeout: 30_000 };
const SIGNALS = ["SIGTERM", "SIGINT"] as const;
const counts = () => SIGNALS.map((s) => process.listenerCount(s));

test("Nest adds no signal listener: the coordinator owns them", limit, async (t) => {
  const before = counts();
  await startHosted(t);
  assert.deepEqual(counts(), before);
});

test("with signals on, the coordinator adds exactly one listener per signal", limit,
  async (t) => {
    const before = counts();
    const { app } = await startHosted(t, {}, { signals: true });
    assert.deepEqual(counts(), before.map((n) => n + 1));
    assert.equal(await app.shutdown.run("test"), 0);
  });

test("the hooks run inside the coordinator's step, with no signal name", limit,
  async (t) => {
    const { app, rows } = await startHosted(t);
    await app.shutdown.run("test");
    const stopped = rows.find((r) => r["msg"] === "api-nest stopped");
    assert.equal(stopped?.["signal"], null);
    const order = rows.flatMap((r) => r["msg"] === "shutdown step"
      ? [String(r["step"])] : r["msg"] === "api-nest stopped" ? ["hooks"] : []);
    assert.deepEqual(order, ["not ready", "drain", "store", "hooks", "nest"]);
  });

test("a second close resolves, and the stop row is written once", limit, async (t) => {
  const { host, rows } = await startHosted(t);
  await host.close();
  await host.close();
  assert.equal(rows.filter((r) => r["msg"] === "api-nest stopped").length, 1);
});

test("the stop hook names the signal Nest gives it", limit, () => {
  const { logger, rows } = rowsLogger();
  new StartupLog(logger).onApplicationShutdown("SIGTERM");
  new StartupLog(logger).onApplicationShutdown();
  assert.deepEqual(rows.map((r) => r["signal"]), ["SIGTERM", null]);
});

test("Terminus is registered with its own shutdown wait off", limit, () => {
  const source = async () => ({ state: "ready", reasons: [] });
  const registered = ObservabilityModule.register({ readiness: source });
  const terminus = registered.imports?.[0] as DynamicModule;
  // the options are the one provider whose value is an object (the others are functions)
  const values = (terminus.providers ?? []).flatMap((p) =>
    "useValue" in p && typeof p.useValue === "object" ? [p.useValue] : []);
  assert.deepEqual(values, [{ errorLogStyle: "json", gracefulShutdownTimeoutMs: 0 }]);
});
