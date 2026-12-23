// file: examples/4.11/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 4.11.12): the semantic changes the generator
// of mutate.mjs cannot invent (a step moved, a timer kept or dropped, a line of a
// Dockerfile or a pod). Each has a class and one or more exact text edits; an edit whose
// text is not in the file exactly once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APP = "server/src/app/start-app.mts";
const STOP = "server/src/cluster/cluster-stop.mts";
const PROD = "server/bin/serve-prod.mts";
const DOCKER = "server/Dockerfile";
const IGNORE = "server/Dockerfile.dockerignore";
const POD = "server/deploy/pod.yaml";
const drainDiag = `        await drainServer(endpoint.server, {
          timeoutMs: stop.SHUTDOWN_TIMEOUT_MS,
          signal,
        });
`;
const killOne = `      if (worker.process.pid !== undefined) kill(worker.process.pid, "SIGKILL");
`;
const termOne = `    if (worker.process.pid !== undefined) kill(worker.process.pid, "SIGTERM");
`;
const stopFirst = `  stopRestarts(); // first: a worker that exits after SIGTERM must not be replaced
`;
const onExit = `  cluster.on("exit", onExit); // before the first signal: no exit can be missed
`;
const storeStep = `    { name: "store", run: () => store.close() },
`;
const drainStep = `    {
      name: "drain",`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // start-app.mts
  m(APP, "env", ['env["HOST"] ?? "127.0.0.1"', '"127.0.0.1"']),
  m(APP, "env", ['  if (isIP(host) === 0) names.push("HOST");\n', ""]),
  m(APP, "env", ['throw new ConfigError(names);', "throw new ConfigError([]);"]),
  m(APP, "logging", ["createLogger({ sink, level: app.LOG_LEVEL }).child(who)",
    "createLogger({ sink, level: app.LOG_LEVEL })"]),
  m(APP, "logging", ['log.child({ role: "diag" })', "log"]),
  m(APP, "logging", ['        log.info("drained", { ...result });\n', ""]),
  m(APP, "ready", ["  const port = await listen(", "  health.markReady();\n  const port = await listen("]),
  m(APP, "ready", ["  health.markReady(); // last: the port is bound and the shutdown can run\n", ""]),
  m(APP, "step", ["        health.markDraining();\n", ""]),
  m(APP, "step", ["        await sleep(stop.READINESS_GRACE_MS, undefined, { signal });\n",
    "        void signal;\n"]),
  m(APP, "step", [drainDiag, ""]),
  m(APP, "step", ["        sampler.stop();\n", ""]),
  m(APP, "step", ["        loop.stop();\n", ""]),
  m(APP, "step", [storeStep, ""], [drainStep, `${storeStep}${drainStep}`]),
  m(APP, "step", ['{ name: "store", run: () => store.close() }', '{ name: "store", run: () => undefined }']),
  m(APP, "step", ["    ...(options.extraSteps ?? []),\n", ""]),
  m(APP, "keep-alive", ["        held = setInterval(() => {}, 1_000_000);\n", ""]),
  m(APP, "keep-alive", ["      clearInterval(held);\n", ""]),
  m(APP, "exit", ["      exit(code);\n", ""]),
  m(APP, "deadline", ["    timeoutMs: stop.SHUTDOWN_TIMEOUT_MS,\n    log,", "    timeoutMs: 60_000,\n    log,"]),
  m(APP, "option", ["diag: withDiag = true", "diag: withDiag = false"]),
  m(APP, "option", ["options.port ?? app.PORT", "app.PORT"]),
  m(APP, "option", ["  if (options.signals === true) shutdown.installSignals();\n", ""]),
  // cluster-stop.mts
  m(STOP, "order", [stopFirst, ""]),
  m(STOP, "order", [stopFirst, ""], ["  await finished.promise;", "  stopRestarts();\n  await finished.promise;"]),
  m(STOP, "order", [onExit, ""], ["  await finished.promise;", `${onExit}  await finished.promise;`]),
  m(STOP, "signal", [termOne, `${termOne}${termOne}`]),
  m(STOP, "signal", ["!worker.isDead()", "true"]),
  m(STOP, "signal", [killOne, ""]),
  m(STOP, "deadline", ["  }, timeoutMs);", "  }, 60_000);"]),
  m(STOP, "deadline", ["  }, timeoutMs);", "  }, timeoutMs * 2);"]),
  m(STOP, "deadline", ["  clearTimeout(deadline);\n", ""]),
  m(STOP, "resolve", ["    if (waiting.size === 0) finished.resolve();", "    finished.resolve();"]),
  m(STOP, "resolve", ["  if (waiting.size === 0) return { exited, failed, killed };\n", ""]),
  m(STOP, "count", ["if (code !== 0) failed += 1;", "if (code === 0) failed += 1;"]),
  m(STOP, "count", ["    exited += 1;\n", "    killed += 1;\n"]),
  m(STOP, "count", ["    if (!waiting.delete(worker.id)) return;\n", "    waiting.delete(worker.id);\n"]),
  m(STOP, "cleanup", ['  cluster.off("exit", onExit);\n', ""]),
  m(STOP, "cleanup", ["    waiting.clear();\n", ""]),
  m(STOP, "logging", ['      log.warn("worker killed", { worker: worker.id, pid: worker.process.pid });\n', ""]),
  // serve-prod.mts
  m(PROD, "exit code", ["  process.exit(EXIT_CONFIG);\n}", "  process.exit(EXIT_FAILURE);\n}"]),
  m(PROD, "exit code", ['reason === "invalid configuration" ? EXIT_CONFIG : EXIT_FAILURE',
    'reason === "invalid configuration" ? EXIT_FAILURE : EXIT_CONFIG']),
  m(PROD, "exit code", ['if (result.killed > 0 || result.failed > 0) throw new Error("not a clean stop");', "void result;"]),
  m(PROD, "branch", ['if (cluster.isWorker || process.env["WORKERS"] === undefined) {', "if (cluster.isWorker) {"]),
  m(PROD, "branch", ["diag: cluster.isPrimary", "diag: true"]),
  m(PROD, "branch", ["signals: true", "signals: false"]),
  m(PROD, "workers", ['workerCount(process.env["WORKERS"], os.availableParallelism())', 'Number(process.env["WORKERS"])']),
  m(PROD, "workers", ["loadShutdownConfig(process.env).SHUTDOWN_TIMEOUT_MS", "10_000"]),
  m(PROD, "workers", ["timeoutMs: timeoutMs + slackMs,", "timeoutMs,"]),
  m(PROD, "workers", ["timeoutMs: timeoutMs + 2 * slackMs,", "timeoutMs,"]),
  m(PROD, "workers", ['.child({ role: "primary" })', ""]),
  m(PROD, "handlers", ["installProcessHandlers({ log: crashLog });\n", ""]),
  // Dockerfile
  m(DOCKER, "user", ["USER node\n", ""]),
  m(DOCKER, "user", ["USER node\n", "USER node\nUSER root\n"]),
  m(DOCKER, "cmd", ['CMD ["node", "--max-old-space-size-percentage=75", "server/bin/serve-prod.mts"]',
    "CMD node --max-old-space-size-percentage=75 server/bin/serve-prod.mts"]),
  m(DOCKER, "cmd", ['"server/bin/serve-prod.mts"]', '"server/bin/serve.mts"]']),
  m(DOCKER, "cmd", ["percentage=75", "percentage=100"]),
  m(DOCKER, "healthcheck", ["/livez`", "/readyz`"]),
  m(DOCKER, "healthcheck", ["--interval=10s", "--interval=11s"]),
  m(DOCKER, "healthcheck", ["--timeout=3s", "--timeout=4s"]),
  m(DOCKER, "healthcheck", ["--retries=3", "--retries=4"]),
  m(DOCKER, "base", ["sha256:c54438ba", "sha256:c54438bb"]),
  m(DOCKER, "base", ["ARG NODE_VERSION=26.14.0", "ARG NODE_VERSION=26.14.1"]),
  m(DOCKER, "base", ["ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@${DIGEST}", "ARG BASE_IMAGE=node:latest"]),
  m(DOCKER, "base", ["FROM ${BASE_IMAGE} AS runner", "FROM node:26.14.0-bookworm-slim AS runner"]),
  m(DOCKER, "install", ["RUN npm ci --omit=dev", "RUN npm ci"]),
  m(DOCKER, "env", [" HOST=0.0.0.0", ""]),
  m(DOCKER, "env", ["PORT=3000", "PORT=3001"]),
  m(DOCKER, "layout", ["EXPOSE 3000\n", "EXPOSE 3001\n"]),
  m(DOCKER, "layout", ["RUN mkdir /data && chown node:node /data", "RUN mkdir /data"]),
  m(DOCKER, "layout", ["COPY --from=deps /app/node_modules ./node_modules\n", ""]),
  // Dockerfile.dockerignore
  m(IGNORE, "ignore", ["node_modules\n", ""]),
  m(IGNORE, "ignore", [".env*\n", ""]),
  m(IGNORE, "ignore", ["server/test\n", ""]),
  m(IGNORE, "ignore", ["**/*.test.mts\n", ""]),
  m(IGNORE, "ignore", ["web\n", ""]),
  // pod.yaml
  m(POD, "grace", ["terminationGracePeriodSeconds: 30", "terminationGracePeriodSeconds: 25"]),
  m(POD, "grace", ["terminationGracePeriodSeconds: 30", "terminationGracePeriodSeconds: 10"]),
  m(POD, "grace", ['"sleep", "5"', '"sleep", "50"']),
  m(POD, "grace", ['value: "10000"', 'value: "20000"']),
  m(POD, "probe", ["httpGet: { path: /readyz,", "httpGet: { path: /livez,"]),
  m(POD, "probe", ["periodSeconds: 5", "periodSeconds: 6"]),
  m(POD, "probe", ["failureThreshold: 15", "failureThreshold: 16"]),
  m(POD, "resources", ["limits: { memory: 256Mi }", "limits: { memory: 128Mi }"]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

const [mode, root, target, idText] = process.argv.slice(2);
function change(mutant, text) {
  return mutant.edits.reduce((out, [from, to]) => {
    const first = out.indexOf(from);
    if (first < 0 || out.indexOf(from, first + 1) >= 0) {
      throw new Error(`mutant ${mutant.id}: "${from.trim()}" is not there exactly once`);
    }
    return out.slice(0, first) + to + out.slice(first + from.length);
  }, text);
}
const lineOf = (mutant, text) =>
  text.slice(0, text.indexOf(mutant.edits[0][0])).split("\n").length;
if (mode === "list") {
  for (const mutant of MUTANTS) {
    const text = readFileSync(join(root, mutant.file), "utf8");
    change(mutant, text); // validates every edit
    const [from, to] = mutant.edits[0];
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: from.trim(), to: to.trim() === "" ? "(deleted)" : to.trim(),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  writeFileSync(join(target, mutant.file),
    change(mutant, readFileSync(join(root, mutant.file), "utf8")));
  console.log("ok");
}
