// file: examples/4.10/lab-a-demo.mts
// Lab A's demo (Section 4.10.11): starts server/bin/serve-diag.mts as a child (order
// server on port 3685, diagnostics on 3686: the chapter's reserved ports), calls the
// endpoint with and without the token, takes one snapshot into a temp folder and asks
// for a second. A second child, with the endpoint not enabled, shows that nothing
// listens. Fake tokens; the first is never printed, and the child's own log is searched
// for it. Both children are killed by pid and the folders removed in `finally`.
// Usage (repository root): env -u NODE_OPTIONS node examples/4.10/lab-a-demo.mts
// Linux or macOS (file modes). Add --samples to print the numbers that vary.
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TOKEN = ["tok", "fake1", "diagdemo", "abcdefghij"].join("_");
const samples = process.argv.includes("--samples");
const root = mkdtempSync(join(tmpdir(), "lab-a-demo-"));
const children: ChildProcess[] = [];

// One serve-diag.mts child; `text()` is everything it has written so far.
function launch(order: number, extra: Record<string, string>) {
  const env: Record<string, string> = {
    PATH: process.env["PATH"] ?? "",
    PORT: String(order),
    DATA_DIR: join(root, `orders-${order}`),
    API_TOKEN: "tok_fake1_orderapitoken_abcdefg",
    DIAG_TOKEN: TOKEN,
    SNAPSHOT_DIR: join(root, `snapshots-${order}`),
    ...extra,
  };
  const script = join(process.cwd(), "acme-orders/server/bin/serve-diag.mts");
  const child = spawn(process.execPath, [script], {
    cwd: root,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(child);
  let output = "";
  const add = (chunk: Buffer): void => void (output += chunk.toString("utf8"));
  child.stdout.on("data", add);
  child.stderr.on("data", add);
  const until = async (needle: string): Promise<void> => {
    const deadline = Date.now() + 20_000;
    while (!output.includes(needle)) {
      if (Date.now() > deadline || child.exitCode !== null) throw new Error("no start");
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };
  return { until, text: () => output };
}

const line = (label: string, text: string): void => console.log(`${label}: ${text}`);

try {
  const on = launch(3685, { DIAG_ENABLED: "true", DIAG_PORT: "3686" });
  await on.until("diagnostics listening");
  const diag = (route: string, method = "GET", token: string | null = TOKEN) =>
    fetch(`http://127.0.0.1:3686${route}`, {
      method,
      headers: token === null ? {} : { authorization: `Bearer ${token}` },
    });

  line("no token", String((await diag("/debug/memory", "GET", null)).status));
  const wrong = await diag("/debug/memory", "GET", "tok_fake1_wrong");
  line("wrong token", String(wrong.status));
  const memory = await diag("/debug/memory");
  const body = (await memory.json()) as Record<string, unknown>;
  const latest = body["latest"] as Record<string, number>;
  line("GET /debug/memory", String(memory.status));
  line("  keys", Object.keys(body).join(", "));
  line("  latest sample keys", Object.keys(latest).join(", "));
  const loop = await diag("/debug/loop");
  const report = (await loop.json()) as Record<string, number>;
  line("GET /debug/loop", String(loop.status));
  line("  keys", Object.keys(report).join(", "));
  const first = await diag("/debug/heapsnapshot", "POST");
  const created = (await first.json()) as { file: string };
  const name = created.file.replace(/\d+/, "<ms>");
  line("POST /debug/heapsnapshot", `${first.status}, ${name}`);
  const second = await diag("/debug/heapsnapshot", "POST");
  line("POST again", `${second.status}, ${JSON.stringify(await second.json())}`);
  const folder = join(root, "snapshots-3685");
  const files = readdirSync(folder);
  const mode = (path: string): string => (statSync(path).mode & 0o777).toString(8);
  line("snapshot folder", `${files.length} file, mode ${mode(folder)}, file mode ` +
    mode(join(folder, files[0] ?? "")));
  const onOrder = await fetch("http://127.0.0.1:3685/debug/memory");
  const health = await fetch("http://127.0.0.1:3685/health");
  line("order port /debug/memory", `${onOrder.status} (its /health ${health.status})`);

  const access = on.text().split("\n").filter((l) => l.includes("diag access"))
    .map((l) => JSON.parse(l) as Record<string, unknown>);
  line("access lines", String(access.length));
  for (const a of access) console.log(`  ${a["method"]} ${a["route"]} ${a["status"]}`);
  line("request id in the log", String(
    access[2]?.["requestId"] === memory.headers.get("x-request-id")));
  line("token in the child's output", String(on.text().includes(TOKEN)));

  // Not enabled: a valid token and a port are set, and still nothing listens.
  const off = launch(3687, { DIAG_PORT: "3688" });
  await off.until('"msg":"listening"');
  const refused = await fetch("http://127.0.0.1:3688/debug/memory").catch(
    (error: Error & { cause?: { code?: string } }) => error.cause?.code,
  );
  line("DIAG_ENABLED not set", `the diagnostics port answers ${String(refused)}`);
  if (samples) {
    console.log(`heapUsed ${latest["heapUsed"]} rss ${latest["rss"]} ` +
      `loop samples ${report["samples"]} utilization ${report["utilization"]}`);
  }
} finally {
  for (const child of children) {
    if (child.pid !== undefined) process.kill(child.pid, "SIGKILL");
  }
  rmSync(root, { recursive: true, force: true });
}
