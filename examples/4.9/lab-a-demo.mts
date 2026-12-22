// file: examples/4.9/lab-a-demo.mts
// Lab A (Section 4.9.11) end to end: runTool against a program that works and six that
// fail, then runSummary with a request id and with a missing log. Names, codes and the
// restored request id are printed; pids, paths and times are not. Run from the root.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { runSummary } from "../../acme-orders/server/src/child/run-summary.mts";
import { runTool, ToolError } from "../../acme-orders/server/src/child/run-tool.mts";
import type { RunToolOptions } from "../../acme-orders/server/src/child/run-tool.mts";
import {
  requireContext,
  withContext,
} from "../../acme-orders/server/src/context/request-context.mts";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";
import { LOG_NAME } from "../../acme-orders/server/src/store/file-store.mts";

const node = process.execPath;
const ignoreTerm = "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)";
const limits: RunToolOptions = { timeoutMs: 20_000, maxBuffer: 1024 };
const abort = new AbortController();
setTimeout(() => abort.abort(), 300);

const cases: [string, Promise<unknown>][] = [
  ["works", runTool(node, ["-p", "process.argv[1]", "a; echo X"], limits)],
  ["exit 4", runTool(node, ["-e", "process.exit(4)"], limits)],
  ["timeout", runTool(node, ["-e", ignoreTerm], { ...limits, timeoutMs: 300 })],
  ["abort", runTool(node, ["-e", ignoreTerm], { ...limits, signal: abort.signal })],
  ["too much", runTool(node, ["-e", "console.log('x'.repeat(5000))"], limits)],
  ["not found", runTool("no-such-binary-xyz", [], limits)],
  ["signal", runTool(node, ["-e", "process.kill(process.pid, 'SIGKILL')"], limits)],
];
const codes = new Set<string>();
const settled = await Promise.allSettled(cases.map(([, call]) => call));
for (const [i, result] of settled.entries()) {
  const label = (cases[i]?.[0] ?? "").padEnd(10);
  if (result.status === "fulfilled") {
    const out = result.value as { stdout: string };
    console.log(`${label} stdout ${JSON.stringify(out.stdout)}`);
    continue;
  }
  const error: unknown = result.reason;
  if (!(error instanceof ToolError)) throw error;
  codes.add(error.code);
  const message = error.message.replace(node, "<node>"); // no absolute path in output
  console.log(`${label} ${error.reason.padEnd(16)} ` +
    `retryable ${String(error.retryable).padEnd(5)} ${message}`);
}

console.log(`code of every failure: ${[...codes].join(", ")}`);

const order = (ref = "", tenantId = ""): string => JSON.stringify({
  ref, tenantId, currency: "EUR", lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});
const dir = await mkdtemp(path.join(os.tmpdir(), "lab-a-demo-"));
const empty = await mkdtemp(path.join(os.tmpdir(), "lab-a-demo-"));
const rows = ["A-1:t1", "A-2:t1", "A-1:t1", "A-3:t2"].map((r) => order(...r.split(":")));
try {
  await writeFile(path.join(dir, LOG_NAME), rows.join("\n") + "\n");
  // the logger writes JSON; each line is printed as `level msg key=value ...`
  const sink = (line: string): void => {
    const parsed = JSON.parse(line) as Record<string, unknown>;
    const { time: _time, level, msg, ...rest } = parsed;
    const pairs = Object.entries(rest).map(([k, v]) => `${k}=${JSON.stringify(v)}`);
    console.log([level, msg, ...pairs].join(" "));
  };
  const log = createLogger({ sink });
  await withContext({ requestId: "req-42", tenantId: "acme" }, async () => {
    log.info("summary started");
    const { requestId } = requireContext();
    const reply = await runSummary(dir, requestId, { timeoutMs: 20_000 });
    log.info("summary done", {
      counts: Object.fromEntries(reply.counts),
      isMap: reply.counts instanceof Map,
      child: reply.requestId,
    });
    try {
      await runSummary(empty, requestId, { timeoutMs: 20_000 });
    } catch (error) {
      if (!(error instanceof ToolError)) throw error;
      log.warn("summary failed", { reason: error.reason, retryable: error.retryable });
    }
  });
} finally {
  await rm(dir, { recursive: true, force: true });
  await rm(empty, { recursive: true, force: true });
}
