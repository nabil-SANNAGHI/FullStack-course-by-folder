// file: acme-orders/server/test/import-run.test.mts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { openOrderStore } from "../src/store/file-store.mts";
import { runImport } from "../src/store/import-run.mts";

// A hung import or child fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

const row = (ref: string): string =>
  JSON.stringify({
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  });
const bad = '{"ref":"S3","tenantId":"t1","currency":"EUR","lines":"none"}';

interface Outcome {
  readonly code: number | null;
  readonly out: string;
  readonly err: string;
}

async function inFolder(body: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "import-"));
  try {
    await body(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// In process: stdout and stderr are collectors, stdin is a stream of the given text.
async function run(
  args: string[],
  stdin = "",
  env: Record<string, string> = {},
): Promise<Outcome> {
  let out = "";
  let err = "";
  const code = await runImport({
    args,
    env,
    stdin: Readable.from([Buffer.from(stdin)], { objectMode: false }),
    stdout: { write: (text) => (out += text) },
    stderr: { write: (text) => (err += text) },
  });
  return { code, out, err };
}

// A real child: its exit code and its two streams, read separately, until 'close'.
async function child(args: string[], stdin = ""): Promise<Outcome> {
  const bin = fileURLToPath(new URL("../bin/import-orders.mts", import.meta.url));
  const proc = spawn(process.execPath, [bin, ...args], { stdio: "pipe" });
  let out = "";
  let err = "";
  proc.stdout.setEncoding("utf8").on("data", (text: string) => (out += text));
  proc.stderr.setEncoding("utf8").on("data", (text: string) => (err += text));
  proc.stdin.end(stdin);
  try {
    const [code] = (await once(proc, "close")) as [number | null];
    return { code, out, err };
  } finally {
    proc.kill("SIGKILL"); // no effect when it already exited
  }
}

test("--file imports three orders, exit 0, nothing on stderr", limit, async () => {
  await inFolder(async (dir) => {
    const file = path.join(dir, "rows.ndjson");
    await writeFile(file, [row("S1"), row("S2"), row("S3")].join("\n") + "\n");
    const result = await run(["--file", file, "--store", path.join(dir, "s")]);
    assert.deepEqual(result, {
      code: 0,
      out: "imported 3 orders, store holds 3\n",
      err: "",
    });
  });
});

test("stdin works, blank lines are skipped, $ACME_STORE_DIR is used", limit, async () => {
  await inFolder(async (dir) => {
    const env = { ACME_STORE_DIR: path.join(dir, "env-store") };
    const result = await run([], `${row("S1")}\n\n${row("S2")}\n`, env);
    assert.equal(result.code, 0);
    assert.equal(result.err, "");
    await using store = await openOrderStore(env.ACME_STORE_DIR);
    assert.equal(store.size, 2);
  });
});

test("a bad line 3 exits 1, names the line, keeps the two before it", limit, async () => {
  await inFolder(async (dir) => {
    const store = path.join(dir, "s");
    const result = await run(["--store", store], [row("S1"), row("S2"), bad].join("\n"));
    assert.equal(result.code, 1);
    assert.equal(result.out, "");
    assert.match(result.err, /^line 3: supplier row is invalid: lines: /);
    assert.match(result.err, /stopped after 2 orders\n$/);
    await using reopened = await openOrderStore(store);
    assert.equal(reopened.size, 2);
  });
});

test("a missing file exits 1, a bad option exits 2", limit, async () => {
  await inFolder(async (dir) => {
    const store = path.join(dir, "s");
    const missing = await run(["--file", path.join(dir, "none"), "--store", store]);
    assert.equal(missing.code, 1);
    assert.match(missing.err, /no such file/);
    const unknown = await run(["--nope"]);
    assert.equal(unknown.code, 2);
    assert.equal(unknown.out, "");
    assert.match(unknown.err, /Unknown option '--nope'\nusage: /);
  });
});

test("a real process: stdin import exits 0, a bad line exits 1", limit, async () => {
  await inFolder(async (dir) => {
    const store = path.join(dir, "s");
    const good = await child(["--store", store], `${row("S1")}\n${row("S2")}\n`);
    assert.deepEqual(good, {
      code: 0,
      out: "imported 2 orders, store holds 2\n",
      err: "",
    });
    const broken = await child(["--store", store], `${row("S4")}\n${bad}\n`);
    assert.equal(broken.code, 1);
    assert.equal(broken.out, "");
    assert.match(broken.err, /^line 2: supplier row is invalid/);
  });
});

test("a real process: a bad option exits 2 with an empty stdout", limit, async () => {
  const result = await child(["--nope"]);
  assert.equal(result.code, 2);
  assert.equal(result.out, "");
  assert.match(result.err, /Unknown option '--nope'/);
});
