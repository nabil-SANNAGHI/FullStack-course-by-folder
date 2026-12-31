// file: examples/5.7/exercises/ex-after-commit/check-after-commit.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-after-commit. The real
// pipeline and DataModule over `:memory:` SQLite, on port 0 (the helper of Lab B).
import "reflect-metadata";
import type { Type } from "@nestjs/common";
import type { TestContext } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { SQLITE_DB } from "../../../../acme-orders/api-nest/src/data/data.module.mts";
import { startData } from "../../../../acme-orders/api-nest/test/data-helpers.mts";
import { bearer } from "../../../../acme-orders/api-nest/test/pipeline-helpers.mts";
import { finish, load, test } from "../harness.mts";
import { events, setProbe } from "./events.mts";

type Exercise = typeof import("./receive.mts");
const { Receipts } = await load<Exercise>(import.meta.dirname, "receive.mjs");

// startData wants a node:test context only for `after`: run those hooks ourselves.
type Run<T> = (base: string, count: () => number) => Promise<T>;
async function withApp<T>(run: Run<T>): Promise<T> {
  const hooks: (() => unknown)[] = [];
  const after = (fn: () => unknown): void => void hooks.push(fn);
  const t = { after } as unknown as TestContext;
  events.length = 0;
  try {
    const { base, moduleRef } = await startData(t, [Receipts as Type],
      { adapter: "sqlite" });
    const db = moduleRef.get<DatabaseSync>(SQLITE_DB, { strict: false });
    const count = (): number =>
      Number((db.prepare("SELECT count(*) AS n FROM orders").get() ?? {})["n"]);
    setProbe(count);
    return await run(base, count);
  } finally {
    for (const hook of hooks.reverse()) await hook();
  }
}
const post = (base: string, query = "") =>
  fetch(`${base}/receipts${query}`, {
    method: "POST", headers: bearer, signal: AbortSignal.timeout(5_000),
  });

await test("a good request stores two orders and sends one event, after the commit",
  () => withApp(async (base, count) => {
    const res = await post(base);
    return res.status === 201 && count() === 2
      && JSON.stringify(await res.json()) === '{"received":2}'
      && events.join("|") === "received 2 (stored: 2)";
  }));
await test("a refused second order: 400, nothing stored, no event",
  () => withApp(async (base, count) => {
    const res = await post(base, "?bad=1");
    const body = (await res.json()) as { error: { code: string } };
    return res.status === 400 && body.error.code === "INVALID_INPUT"
      && count() === 0 && events.length === 0;
  }));
await test("a refusal does not stop the next good request from sending its event",
  () => withApp(async (base, count) => {
    await post(base, "?bad=1");
    const res = await post(base);
    return res.status === 201 && count() === 2
      && events.join("|") === "received 2 (stored: 2)";
  }));
await test("two good requests send two events",
  () => withApp(async (base) => {
    await post(base);
    await post(base);
    return events.length === 2 && events.every((e) => e === "received 2 (stored: 2)");
  }));
finish(
  "the event leaves after the commit, once per unit, and never for a failed one",
  "ex-after-commit: send the event with afterCommit, not inside the handler",
);
