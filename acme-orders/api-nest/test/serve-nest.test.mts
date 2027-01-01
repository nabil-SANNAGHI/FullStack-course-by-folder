// file: acme-orders/api-nest/test/serve-nest.test.mts
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { access, writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { TOKEN, tempDir } from "./helpers.mts";
import type { Row } from "./helpers.mts";

// The compiled bin runs as a child (this file is compiled too): its exit code and its
// log rows are what an operator sees, as in api-express/test/serve-express.test.mts.
const SERVE = fileURLToPath(new URL("../bin/serve-nest.mjs", import.meta.url));
const limit = { timeout: 30_000 };

// PORT starts at 1 in the configuration, so the test asks the system for a free one.
async function freePort(): Promise<number> {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address() as net.AddressInfo;
  probe.close();
  await once(probe, "close");
  return port;
}

// Only PATH is inherited. With `flags`, the folder and the port come from --dir and
// --port, and the environment holds ones that must lose. The child is killed by pid in
// t.after() whatever happened.
async function launch(t: TestContext, flags: boolean) {
  const dir = await tempDir(t);
  const port = await freePort();
  const env = {
    PATH: process.env["PATH"] ?? "",
    API_TOKEN: TOKEN,
    DATA_DIR: path.join(dir, "from-env"),
    PORT: flags ? "not-a-port" : String(port),
    READINESS_GRACE_MS: "0",
    SHUTDOWN_TIMEOUT_MS: "5000",
  };
  const args = flags
    ? [SERVE, "--dir", path.join(dir, "from-flag"), "--port", String(port)]
    : [SERVE];
  const stdio: ["ignore", "pipe", "inherit"] = ["ignore", "pipe", "inherit"];
  const child = spawn(process.execPath, args, { env, stdio });
  const closed = once(child, "close").then(([code]) => code as number | null);
  t.after(async () => {
    child.kill("SIGKILL"); // a no-op when the child already ended
    await closed;
  });
  const rows: Row[] = [];
  let rest = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop() ?? "";
    for (const part of parts) rows.push(JSON.parse(part) as Row);
  });
  for (let i = 0; i < 2_000 && !rows.some((r) => r["msg"] === "listening"); i++) {
    await sleep(10);
  }
  assert.ok(rows.some((r) => r["msg"] === "listening"), "waited for listening");
  return { child, closed, rows, dir, url: `http://127.0.0.1:${port}` };
}

test("flags beat the environment; /health answers; SIGTERM ends 0", limit, async (t) => {
  const app = await launch(t, true);
  const res = await fetch(`${app.url}/health`);
  assert.deepEqual(await res.json(), { status: "ok" });
  app.child.kill("SIGTERM");
  assert.equal(await app.closed, 0);
  await access(path.join(app.dir, "from-flag")); // the store opened where --dir said
  await assert.rejects(access(path.join(app.dir, "from-env")), { code: "ENOENT" });
});

test("without flags the environment decides; the hooks run at the stop", limit,
  async (t) => {
    const app = await launch(t, false);
    assert.equal((await fetch(`${app.url}/health`)).status, 200); // PORT, not a default
    app.child.kill("SIGTERM");
    assert.equal(await app.closed, 0);
    const msgs = app.rows.map((r) => String(r["msg"]));
    assert.deepEqual(msgs.filter((m) => m.startsWith("api-nest")),
      ["api-nest ready", "api-nest stopped"]);
    assert.ok(msgs.indexOf("api-nest ready") < msgs.indexOf("listening"));
    const steps = app.rows.filter((r) => r["msg"] === "shutdown step");
    assert.deepEqual(steps.map((r) => r["step"]),
      ["not ready", "drain", "store", "nest"]);
    await access(path.join(app.dir, "from-env"));
  });

test("the served process's details route reads the coordinator's Health", limit,
  async (t) => {
    const app = await launch(t, false);
    const res = await fetch(`${app.url}/health/details`,
      { headers: { authorization: "Bearer tok-ana" } });
    const body = (await res.json()) as { details: { readiness: { state: string } } };
    assert.equal(res.status, 200);
    assert.equal(body.details.readiness.state, "ready");
    app.child.kill("SIGTERM");
    assert.equal(await app.closed, 0);
  });

test("a bad configuration exits 2, a crash at start exits 1", limit, async (t) => {
  const dir = await tempDir(t);
  const run = (extra: Record<string, string>) =>
    spawnSync(process.execPath, [SERVE], {
      env: { PATH: process.env["PATH"] ?? "", API_TOKEN: TOKEN, ...extra },
      encoding: "utf8",
      timeout: 20_000,
      killSignal: "SIGKILL",
    });
  const refused = run({ API_TOKEN: "short" });
  assert.equal(refused.status, 2);
  assert.equal(refused.stderr.trim(), "invalid configuration: API_TOKEN");
  assert.equal(refused.stdout, ""); // nothing was started
  // A store folder below a file cannot be made: not a configuration error, a crash.
  const file = path.join(dir, "a-file");
  await writeFile(file, "x");
  const port = String(await freePort());
  const crashed = run({ DATA_DIR: path.join(file, "orders"), PORT: port });
  assert.equal(crashed.status, 1);
  const row = JSON.parse(crashed.stdout.trim().split("\n")[0] ?? "") as Row;
  assert.deepEqual([row["msg"], row["origin"]],
    ["process failing", "unhandledRejection"]);
  assert.ok(!crashed.stderr.includes("invalid configuration"));
});
