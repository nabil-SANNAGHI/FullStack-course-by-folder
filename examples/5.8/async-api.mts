// file: examples/5.8/async-api.mts
// The asynchronous API pattern (Section 5.8.8) on node:http, over the queue of Section
// 5.8.3 and the tenant helper of Section 5.8.4. POST /imports answers 202 with a
// Location; GET /imports/:id reports the job; an Idempotency-Key makes a retry safe.
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createMemoryQueue } from "./queue-cut.mts";
import { asTenant, current, runAsTenant } from "./tenant-cut.mts";

const KEY = /^[A-Za-z0-9_-]{8,64}$/;
const STATUS = { waiting: "queued", active: "running", completed: "succeeded",
  failed: "failed" } as const;

let release: () => void = () => {};
const gate = new Promise<void>((resolve) => { release = resolve; });
const queue = createMemoryQueue(
  { concurrency: 1, attempts: 1, baseDelayMs: 1, maxDelayMs: 1 });
queue.process<{ tenant: string; rows: unknown[] }>("import", (job) =>
  runAsTenant(job, async () => { await gate; return { stored: job.data.rows.length }; }));

class Imports {
  // tenant and key -> the job it made, and a fingerprint of the body that made it
  readonly claims = new Map<string, { id: string; fingerprint: string }>();
  readonly lateClaim: boolean; // true only to show the bug
  constructor(lateClaim: boolean) { this.lateClaim = lateClaim; }

  // undefined: this key was used before with another body
  async submit(key: string, rows: unknown[]) {
    const tenant = current();
    const slot = `${tenant.length}:${tenant}${key}`; // length-prefixed
    const fingerprint = createHash("sha256").update(JSON.stringify(rows)).digest("hex");
    const claimed = this.claims.get(slot);
    if (claimed !== undefined) {
      return claimed.fingerprint === fingerprint
        ? { id: claimed.id, replayed: true } : undefined;
    }
    if (this.lateClaim) await Promise.resolve(); // the bug: an await before the claim
    const id = randomUUID();
    this.claims.set(slot, { id, fingerprint }); // no await since the check above
    try {
      await queue.add("import", { tenant, rows }, { jobId: id });
    } catch (error: unknown) {
      this.claims.delete(slot); // nothing was queued: the client may retry
      throw error;
    }
    return { id, replayed: false };
  }

  // another tenant's job, or one that is no import, is not found (never forbidden)
  async status(id: string) {
    const job = await queue.get(id);
    const tenant = (job?.data as { tenant?: string } | undefined)?.tenant;
    if (job === undefined || job.name !== "import" || tenant !== current()) return;
    const stored = (job.result as { stored: number } | undefined)?.stored;
    return { id, status: STATUS[job.state], ...(stored === undefined ? {} : { stored }) };
  }
}

const send = (res: ServerResponse, code: number, body: unknown, more = {}): void => {
  res.writeHead(code, { "content-type": "application/json", ...more });
  res.end(JSON.stringify(body));
};

async function handle(imports: Imports, req: IncomingMessage, res: ServerResponse) {
  const match = /^\/imports(?:\/([^/]+))?$/.exec(req.url ?? "");
  if (match === null) return send(res, 404, { code: "NOT_FOUND" });
  const id = match[1];
  if (id !== undefined) {
    if (req.method !== "GET") return send(res, 405, { code: "METHOD" }, { allow: "GET" });
    const view = await imports.status(id);
    if (view === undefined) return send(res, 404, { code: "NOT_FOUND" });
    return send(res, 200, view);
  }
  if (req.method !== "POST") return send(res, 405, { code: "METHOD" }, { allow: "POST" });
  // the header is checked here: Nest 12.8.0 `@Headers` takes a name and no schema
  const key = req.headers["idempotency-key"];
  if (typeof key !== "string" || !KEY.test(key)) {
    const message = "Idempotency-Key: 8 to 64 letters, digits, - or _";
    return send(res, 400, { code: "INVALID_INPUT", message });
  }
  let text = "";
  for await (const chunk of req) text += String(chunk);
  const rows: unknown = (JSON.parse(text) as { rows?: unknown }).rows;
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 1000) {
    return send(res, 400, { code: "INVALID_INPUT", message: "rows: 1 to 1000" });
  }
  const made = await imports.submit(key, rows);
  if (made === undefined) return send(res, 409, { code: "IDEMPOTENCY_KEY_REUSED" });
  const headers: Record<string, string> = { location: `/imports/${made.id}` };
  if (made.replayed) headers["idempotent-replayed"] = "true";
  send(res, 202, { id: made.id, status: "queued" }, headers);
}

const imports = new Imports(false);
const server = createServer((req, res) => {
  const tenant = String(req.headers["x-tenant"]); // stand-in for the login of Part 05
  asTenant(tenant, () => handle(imports, req, res)).catch(() => send(res, 500, {}));
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const port = typeof address === "object" && address !== null ? address.port : 0;
const base = `http://127.0.0.1:${port}`;

const ids: string[] = []; // job ids differ per run, so the output says <job N>
const tag = (text: string): string => text.replace(/[0-9a-f-]{36}/g, (uuid) => {
  if (!ids.includes(uuid)) ids.push(uuid);
  return `<job ${ids.indexOf(uuid) + 1}>`;
});
const at = (n: number): string => `/imports/${ids[n - 1]}`; // the path of <job n>

async function call(
  method: string, path: string, tenant: string, key?: string, rows = 0,
) {
  const headers: Record<string, string> = { "x-tenant": tenant };
  if (key !== undefined) headers["idempotency-key"] = key;
  const list = Array.from({ length: rows }, (_, n) => ({ ref: `R-${n}` }));
  const body = rows === 0 ? undefined : JSON.stringify({ rows: list });
  const res = await fetch(base + path, { method, headers, body });
  const sent = ["location", "idempotent-replayed", "allow"]
    .map((name) => res.headers.get(name)).filter((value) => value !== null);
  const data = Object.entries(await res.json() as Record<string, unknown>)
    .filter(([name]) => name !== "id" && name !== "message").map(([, v]) => String(v));
  const line = `${method} ${tag(path)} ${tenant} ${key ?? "-"} -> ${res.status}`;
  console.log(`${line} ${data.join(" ")} ${tag(sent.join(" "))}`.trimEnd());
}

await call("POST", "/imports", "acme", "import-0001", 3);
await call("GET", at(1), "acme");
await call("POST", "/imports", "acme", "import-0001", 3);
await call("POST", "/imports", "acme", "import-0001", 4);
await call("POST", "/imports", "acme", "abc", 3);
await call("POST", "/imports", "acme", undefined, 3);
await call("POST", "/imports", "globex", "import-0001", 3);
await call("POST", "/imports", "acme", "import-0002", 2);
await call("GET", at(3), "acme"); // queued: one loop, and <job 1> holds it
await call("GET", at(1), "globex");
await call("GET", "/imports/batch", "acme");
await call("DELETE", "/imports", "acme");
await call("POST", at(1), "acme");
release();
await queue.drain();
await call("GET", at(1), "acme");

for (const late of [false, true]) {
  const test = new Imports(late);
  const sent = await asTenant("acme", () => Promise.all(
    Array.from({ length: 20 }, () => test.submit("import-0009", [{ ref: "R-0" }]))));
  const jobs = new Set(sent.map((made) => made?.id)).size;
  const replays = sent.filter((made) => made?.replayed).length;
  const said = `${jobs} job(s), ${replays} replayed`;
  console.log(`late claim ${late}: 20 requests, one key -> ${said}`);
}

await queue.close();
const before = imports.claims.size;
const refused = await asTenant("acme", () => imports.submit("import-0003", [{}]))
  .catch((error: unknown) => (error instanceof Error ? error.message : "?"));
console.log(`closed queue: ${refused}; claims ${before} -> ${imports.claims.size}`);
server.close();
server.closeAllConnections();
