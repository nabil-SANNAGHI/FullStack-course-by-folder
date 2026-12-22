// file: examples/4.8/quiz/quiz.mts
// Items 1 to 6 and 8 of the 4.8.15 quiz: one line of output each.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { loadConfig } from "../config-schema.mts";
import { mapError } from "../error-mapping.mts";

// Same key pattern as examples/4.8/redact.mts (that file starts a server on import).
const DENY = /authorization|cookie|password|secret|token|api[-_]?key/i;
const mask = (k: string, v: string) => (DENY.test(k) ? "[redacted]" : v);
const redact = (o: Record<string, string>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mask(k, v)]));

// A child node process without the sandbox's NODE_OPTIONS; the wait is bounded.
function child(args: string[], env: Record<string, string>) {
  const { NODE_OPTIONS: _skip, ...base } = process.env;
  const run = spawnSync(process.execPath, args, {
    env: { ...base, ...env }, encoding: "utf8", timeout: 20_000,
  });
  return { out: run.stdout.trim(), code: run.status };
}

console.log("1", JSON.stringify(parseEnv("A=b#c")));

const dir = mkdtempSync(join(tmpdir(), "quiz-"));
writeFileSync(join(dir, "a.env"), "PORT=2\n");
const show = 'console.log("PORT", process.env.PORT)';
const two = child([`--env-file=${join(dir, "a.env")}`, "-e", show], { PORT: "1" });
console.log("2", two.out);
rmSync(dir, { recursive: true });

console.log("3", JSON.stringify(new Error("x")));

const only = 'process.on("uncaughtException", (e) => console.log("logged"));' +
  'setTimeout(() => { throw new Error("boom"); }, 10);';
const four = child(["-e", only], {});
console.log("4", four.out, "exit", four.code);

const bug = mapError(new TypeError("secret detail"));
console.log("5", bug.status, JSON.stringify({ error: { code: bug.code } }));

try {
  loadConfig({ PORT: "" });
} catch (error) {
  console.log("6", (error as Error).message.split("\n")[0]);
}

const url = "https://pay.acme.test/cb?token=abc123";
console.log("8", JSON.stringify(redact({ Authorization: "Bearer abc123", url })));
