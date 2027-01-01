#!/usr/bin/env python3
"""Hand-written mutants of the Chapter 5.10 lab prototype (a FORECAST for the lab's mutation
run, not the lab's run). Usage: python3 mutants.py <copy folder T> (made by mutants.sh).
Each mutant edits ONE file of the copy, rebuilds api-nest without type checks, runs the
test files named and records killed / survived / hung / not applied; the file is restored.
One at a time, serial, each run under timeout."""
import os, re, shutil, subprocess, sys, time

T = sys.argv[1]
L = "api-nest/src/observability/"
MUTANTS = [
 # id, file, old, new, test files
 ("l-boot-contexts-emptied", L+"nest-logger.mts", '"NestFactory", "InstanceLoader", "RoutesResolver", "RouterExplorer", "NestApplication"', '"x"', ["nest-logger", "nest-boot-log"]),
 ("l-boot-not-debug", L+"nest-logger.mts", 'BOOT_CONTEXTS.has(context) ? "debug" : "info"', 'BOOT_CONTEXTS.has(context) ? "info" : "info"', ["nest-logger", "nest-boot-log"]),
 ("l-log-always-debug", L+"nest-logger.mts", 'BOOT_CONTEXTS.has(context) ? "debug" : "info"', '"debug"', ["nest-logger"]),
 ("l-stack-regex", L+"nest-logger.mts", r"/\n\s+at /", "/ZZZ/", ["nest-logger"]),
 ("l-two-strings-swapped", L+"nest-logger.mts", "return { context: strings.at(-1), stack: strings.at(-2), values };", "return { context: strings.at(-2), stack: strings.at(-1), values };", ["nest-logger"]),
 ("l-context-dropped", L+"nest-logger.mts", 'if (context !== undefined) fields["context"] = context;', "", ["nest-logger"]),
 ("l-params-dropped", L+"nest-logger.mts", 'if (values.length > 0) fields["params"] = values;', "", ["nest-logger"]),
 ("l-error-as-info", L+"nest-logger.mts", 'this.write("error", message, context, values, stack === undefined ? {} : { stack });', 'this.write("info", message, context, values, stack === undefined ? {} : { stack });', ["nest-logger"]),
 ("l-error-stack-dropped", L+"nest-logger.mts", 'stack === undefined ? {} : { stack });\n  }\n\n  warn', '{});\n  }\n\n  warn', ["nest-logger"]),
 ("l-warn-as-info", L+"nest-logger.mts", 'this.write("warn", message, context, values);', 'this.write("info", message, context, values);', ["nest-logger"]),
 ("l-verbose-dropped", L+"nest-logger.mts", "    this.debug(message, ...params);\n", "", ["nest-logger"]),
 ("l-fatal-flag-dropped", L+"nest-logger.mts", "{ fatal: true, ...(stack", "{ ...(stack", ["nest-logger"]),
 ("l-error-object-message", L+"nest-logger.mts", 'fields["err"] = message;\n      this.logger[level](message.message, fields);', 'this.logger[level](message.message, fields);', ["nest-logger"]),
 ("l-object-message-dropped", L+"nest-logger.mts", 'fields["message"] = message;', "", ["nest-logger"]),
 ("l-object-label", L+"nest-logger.mts", 'this.logger[level]("(object)", fields);', 'this.logger[level]("object", fields);', ["nest-logger"]),
 ("r-indicator-always-up", L+"readiness.indicator.mts", "reasons.length === 0 ? session.up({ state }) : session.down({ state, reasons })", "session.up({ state })", ["health-details"]),
 ("r-indicator-inverted", L+"readiness.indicator.mts", "reasons.length === 0 ?", "reasons.length > 0 ?", ["health-details"]),
 ("r-reasons-dropped", L+"readiness.indicator.mts", "session.down({ state, reasons })", "session.down({ state })", ["health-details"]),
 ("r-key-changed", L+"readiness.indicator.mts", "this.indicators.check(key)", 'this.indicators.check("x")', ["health-details"]),
 ("c-roles-dropped", L+"health-details.controller.mts", '@Roles(["staff"])\n', "", ["health-details"]),
 ("c-roles-anyone", L+"health-details.controller.mts", '@Roles(["staff"])', '@Roles(["staff", "shopper"])', ["health-details"]),
 ("c-status-503-dropped", L+"health-details.controller.mts", "      res.status(503);\n", "", ["health-details"]),
 ("c-rethrow-all", L+"health-details.controller.mts", "if (!(error instanceof ServiceUnavailableException)) throw error;", "throw error;", ["health-details"]),
 ("c-no-405", L+"health-details.controller.mts", '  @All()\n  other(): never {\n    throw new MethodNotAllowed("GET");\n  }\n', "", ["health-details"]),
 ("c-healthcheck-decorator", L+"health-details.controller.mts", "  @HealthCheck()\n", "", ["health-details"]),
 ("o-graceful-timeout-on", L+"observability.module.mts", "gracefulShutdownTimeoutMs: 0", "gracefulShutdownTimeoutMs: 1", ["shutdown-owner", "health-details"]),
 ("o-not-registered", "api-nest/src/app.module.mts", "...(observability === undefined ? [] : [ObservabilityModule.register(observability)]),", "", ["health-details"]),
 ("h-no-use-logger", "api-nest/src/nest-host.mts", "      created.useLogger(created.get(NestLogger));\n", "", ["nest-boot-log", "nest-logger"]),
 ("h-no-buffer", "api-nest/src/nest-host.mts", "bufferLogs: true, ", "bufferLogs: false, ", ["nest-boot-log"]),
 ("h-health-never-attached", "api-nest/src/nest-host.mts", "      health = attached;\n", "", ["health-details"]),
 ("h-starting-ready", "api-nest/src/nest-host.mts", 'reasons: ["starting"] }', "reasons: [] }", ["health-details"]),
 ("h-close-twice", "api-nest/src/nest-host.mts", "      app = undefined;\n", "", ["shutdown-owner"]),
 ("s-since-start-dropped", "api-nest/src/startup/startup-log.service.mts", ", { sinceStartMs: Math.round(performance.now()) }", "", ["nest-boot-log"]),
 ("s-signal-always-null", "api-nest/src/startup/startup-log.service.mts", "signal: signal ?? null", "signal: null", ["shutdown-owner"]),
 ("d-non-root-dropped", "api-nest/Dockerfile", "USER node\n", "", ["dockerfile"]),
 ("d-dev-deps-shipped", "api-nest/Dockerfile", "npm ci --omit=dev --ignore-scripts", "npm ci --ignore-scripts", ["dockerfile"]),
 ("d-shell-form-cmd", "api-nest/Dockerfile", 'CMD ["node", "--max-old-space-size-percentage=75", "api-nest/dist/api-nest/bin/serve-nest.mjs"]', "CMD node api-nest/dist/api-nest/bin/serve-nest.mjs", ["dockerfile"]),
 ("d-no-healthcheck", "api-nest/Dockerfile", "HEALTHCHECK", "# HEALTHCHECK", ["dockerfile"]),
 ("d-floating-base", "api-nest/Dockerfile", "ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@${DIGEST}", "ARG BASE_IMAGE=node:latest", ["dockerfile"]),
 ("p-microservices-dev", "package.json", '"@nestjs/microservices": "12.8.0"', '"@nestjs/microservicez": "12.8.0"', ["production-deps"]),
 ("u-core-range", "package.json", '"@nestjs/core": "12.8.0"', '"@nestjs/core": "^12.8.0"', ["upgrade-checklist"]),
 ("u-ts-7", "package.json", '"typescript": "6.0.3"', '"typescript": "7.1.2"', ["upgrade-checklist"]),
 ("u-terminus-drift", "package.json", '"@nestjs/terminus": "12.2.1"', '"@nestjs/terminus": "12.2.0"', ["upgrade-checklist"]),
]
def sh(cmd, timeout):
    try:
        r = subprocess.run(cmd, cwd=T, shell=True, capture_output=True, text=True, timeout=timeout)
        return r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired:
        return 124, "timeout"
rows = []
for m in MUTANTS:
    mid, path, old, new, tests = m[:5]
    extra = m[5:]
    full = os.path.join(T, path)
    original = open(full).read()
    saved = {path: original}
    if old not in original:
        rows.append((mid, path, "not applied", "pattern not found")); continue
    mutated = original.replace(old, new, 1)
    open(full, "w").write(mutated)
    if extra:
        p2 = os.path.join(T, extra[0]); saved[extra[0]] = open(p2).read()
        if extra[1] not in saved[extra[0]]:
            for k, v in saved.items(): open(os.path.join(T, k), "w").write(v)
            rows.append((mid, path, "not applied", "second pattern not found")); continue
        open(p2, "w").write(saved[extra[0]].replace(extra[1], extra[2], 1))
    code, out = sh("rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck", 120)
    if code != 0:
        verdict = "skipped (does not build)"
    else:
        files = " ".join(f"api-nest/dist/api-nest/test/{t}.test.mjs" for t in tests)
        code, out = sh(f"timeout -k 3 60 node --test --test-timeout=15000 {files}", 80)
        failed = re.search(r"^ℹ fail (\d+)", out, re.M)
        if code == 124 or "timeout" == out: verdict = "hung"
        elif failed and int(failed.group(1)) > 0: verdict = "killed"
        elif code == 0: verdict = "survived"
        else: verdict = "killed (exit %d)" % code
    for k, v in saved.items(): open(os.path.join(T, k), "w").write(v)
    rows.append((mid, path, verdict, ""))
    print(f"{mid:34} {verdict}", flush=True)
killed = sum(1 for r in rows if r[2].startswith("killed"))
survived = [r for r in rows if r[2] == "survived"]
hung = [r for r in rows if r[2] == "hung"]
skipped = [r for r in rows if r[2].startswith(("skipped", "not applied"))]
print(f"\nmutants {len(rows)}: killed {killed}, survived {len(survived)}, hung {len(hung)}, not run {len(skipped)}")
for r in survived: print("SURVIVED", r[0], r[1])
for r in hung: print("HUNG", r[0], r[1])
for r in skipped: print("NOT RUN", r[0], r[2], r[3])
