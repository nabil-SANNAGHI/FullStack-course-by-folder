// file: acme-orders/api-express/test/serve-express.test.mts
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { LOG_NAME } from "../../server/src/store/file-store.mts";

// serve-express.mts runs as a child, the way serve-prod.test.mts runs its entry point
// (Section 4.11.12): its exit code and its log lines are what an operator sees.
const SERVE = fileURLToPath(new URL("../bin/serve-express.mts", import.meta.url));
const limit = { timeout: 30_000 };
const TOKEN = "tok_fake1_abcdefghijklmnop";
type Line = Record<string, unknown>;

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

// Only PATH is inherited. The child is killed by pid in t.after() whatever happened.
// With `flags`, the data folder and the port come from --dir and --port, and the
// environment holds a folder and a port that must lose to them.
async function launch(t: TestContext, flags = false) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "serve-express-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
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
  const lines: Line[] = [];
  let rest = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop() ?? "";
    for (const part of parts) lines.push(JSON.parse(part) as Line);
  });
  const until = async (msg: string, n = 1): Promise<void> => {
    const count = () => lines.filter((l) => l["msg"] === msg).length;
    for (let i = 0; i < 2_000 && count() < n; i++) await sleep(10);
    assert.ok(count() >= n, `waited for ${n} x ${msg}`);
  };
  return { child, closed, lines, until, dir, url: `http://127.0.0.1:${port}` };
}

test("flags beat the environment; Express and /livez answer", limit, async (t) => {
  const app = await launch(t, true);
  await app.until("listening");
  const order = {
    ref: "PO-1",
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
  const created = await fetch(`${app.url}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(order),
  });
  assert.equal(created.status, 201);
  assert.equal(created.headers.get("location"), "/orders/PO-1");
  const found = await fetch(`${app.url}/orders/PO-1`);
  assert.equal(((await found.json()) as { ref: string }).ref, "PO-1");
  assert.equal((await fetch(`${app.url}/livez`)).status, 200);
  assert.equal((await fetch(`${app.url}/readyz`)).status, 200);
  // Only the Express access log has a route field: this is the Express server.
  await app.until("access", 2);
  const routes = app.lines.filter((l) => l["msg"] === "access").map((l) => l["route"]);
  assert.deepEqual(routes, ["/orders", "/orders/:ref"]);
  await access(path.join(app.dir, "from-flag", LOG_NAME)); // --dir, not DATA_DIR
  await assert.rejects(access(path.join(app.dir, "from-env")), { code: "ENOENT" });
});

test("a bad configuration exits 2, a crash at start exits 1", limit, async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "serve-express-refuse-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const run = (extra: Record<string, string>) =>
    spawnSync(process.execPath, [SERVE], {
      env: { PATH: process.env["PATH"] ?? "", API_TOKEN: TOKEN, ...extra },
      encoding: "utf8",
      timeout: 20_000,
      killSignal: "SIGKILL",
    });
  const refused = run({ PORT: "not-a-port" });
  assert.equal(refused.status, 2);
  assert.equal(refused.stderr.trim(), "invalid configuration: PORT");
  assert.equal(refused.stdout, ""); // nothing was started
  // A store folder below a file cannot be made: not a configuration error, a crash.
  const file = path.join(dir, "a-file");
  await writeFile(file, "x");
  const port = String(await freePort());
  const crashed = run({ DATA_DIR: path.join(file, "orders"), PORT: port });
  assert.equal(crashed.status, 1);
  assert.ok(crashed.stdout.includes('"process failing"')); // logged, on stdout
  assert.ok(!crashed.stderr.includes("invalid configuration"));
});

test("SIGTERM ends the child with exit 0 after the drained line", limit, async (t) => {
  const app = await launch(t);
  await app.until("listening");
  app.child.kill("SIGTERM");
  assert.equal(await app.closed, 0);
  const msgs = app.lines.map((l) => l["msg"]);
  assert.ok(msgs.includes("drained"));
  assert.ok(msgs.indexOf("drained") < msgs.lastIndexOf("shutdown step"));
  const steps = app.lines.filter((l) => l["msg"] === "shutdown step");
  assert.deepEqual(steps.map((l) => l["step"]), ["not ready", "drain", "store"]);
  await access(path.join(app.dir, "from-env")); // no flag: DATA_DIR is the store folder
});
