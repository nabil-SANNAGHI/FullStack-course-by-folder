#!/usr/bin/env python3
"""Hand-written mutants of the Chapter 5.8 lab prototype (a FORECAST for the lab's mutation
run, not the lab's run). Usage: python3 mutants.py <copy folder T> (made by mutants.sh).
Each mutant edits ONE file of the copy, rebuilds api-nest without type checks, runs the
test files named and records killed / survived / hung / not applied; the file is restored.
One at a time, serial, each run under timeout."""
import os, re, shutil, subprocess, sys, time

T = sys.argv[1]
J = "api-nest/src/jobs/"
Q = "memory-queue"
MUTANTS = [
 # id, file, old, new, test files
 ("q-attempt-not-counted", J+"memory-queue.mts", "record.attempts = attempt;", "", ["memory-queue", "imports"]),
 ("q-one-loop", J+"memory-queue.mts", "{ length: options.concurrency }", "{ length: 1 }", ["memory-queue"]),
 ("q-abort-signal-dropped", J+"memory-queue.mts", "signal: stop.signal,", "", ["memory-queue"]),
 ("q-close-check-after-shift", J+"memory-queue.mts", "      if (closed) return undefined; // jobs still waiting are left: memory keeps no more\n      const next = waiting.shift();\n      if (next !== undefined) return next;", "      const next = waiting.shift();\n      if (next !== undefined) return next;\n      if (closed) return undefined;", ["memory-queue"]),
 ("q-pending-not-counted", J+"memory-queue.mts", "      pending += 1;\n", "", ["memory-queue"]),
 ("q-pending-not-released", J+"memory-queue.mts", "      pending -= 1;\n", "", ["memory-queue"]),
 ("q-random-dropped", J+"memory-queue.mts", "...(options.random === undefined ? {} : { random: options.random }),", "", ["memory-queue"]),
 ("q-first-reason", J+"memory-queue.mts", "error.errors.at(-1)", "error.errors.at(0)", ["memory-queue"]),
 ("q-dedupe-off", J+"memory-queue.mts", "if (existing !== undefined) return info(existing)", "if (false as boolean) return info(existing)", ["memory-queue"]),
 ("q-no-wake", J+"memory-queue.mts", "      wakers.shift()?.();\n", "", ["memory-queue"]),
 ("q-add-after-close", J+"memory-queue.mts", '      if (closed) throw new Error("the queue is closed");\n', "", ["memory-queue"]),
 ("q-no-handler-ok", J+"memory-queue.mts", 'throw new AppError("INVALID_INPUT", `no handler for job ${record.name}`);', "return;", ["memory-queue"]),
 ("q-one-attempt", J+"memory-queue.mts", "attempts: options.attempts,", "attempts: 1,", ["memory-queue"]),
 ("q-result-dropped", J+"memory-queue.mts", "record.result = await retry(", "await retry(", ["memory-queue", "imports"]),
 ("q-failed-reason-dropped", J+"memory-queue.mts", "record.failedReason = last instanceof Error ? last.message : String(last);", "", ["memory-queue", "imports"]),
 ("q-idle-not-released-on-close", J+"memory-queue.mts", "      for (const resolve of idle.splice(0)) resolve(); // waiting jobs will not run\n", "", ["memory-queue"]),
 ("l-memory-expiry-gte", J+"job-lock.mts", "current.expiresAt > now()", "current.expiresAt >= now()", ["job-lock"]),
 ("l-memory-release-any", J+"job-lock.mts", "if (held.get(name)?.holder === holder) held.delete(name);", "held.delete(name);", ["job-lock"]),
 ("l-sqlite-expiry-lt", J+"job-lock.mts", "WHERE job_locks.expires_at <= :now", "WHERE job_locks.expires_at < :now", ["job-lock"]),
 ("l-sqlite-release-any-holder", J+"job-lock.mts", '"DELETE FROM job_locks WHERE name = ? AND holder = ?"', '"DELETE FROM job_locks WHERE name = ? AND ? IS NOT NULL"', ["job-lock"]),
 ("l-sqlite-always-lease", J+"job-lock.mts", "      if (row === undefined) return undefined;\n", "", ["job-lock", "nightly-export"]),
 ("l-sqlite-ttl-zero", J+"job-lock.mts", "expires: at + ttlMs", "expires: at", ["job-lock"]),
 ("s-fingerprint-ignored", J+"imports.service.mts", "if (claimed.fingerprint !== fingerprint) {", "if (false as boolean) {", ["imports"]),
 ("s-claim-without-tenant", J+"imports.service.mts", "const claimKey = `${tenant.length}:${tenant}${key}`;", "const claimKey = key;", ["imports"]),
 ("s-claim-after-await", J+"imports.service.mts", '    this.claims.set(claimKey, { id, fingerprint }); // no await since the check above\n    try {\n      await this.queue.add<ImportJob>("import-orders", { tenant, rows: body.rows },\n        { jobId: id });', '    try {\n      await this.queue.add<ImportJob>("import-orders", { tenant, rows: body.rows },\n        { jobId: id });\n      this.claims.set(claimKey, { id, fingerprint });', ["imports"]),
 ("s-claim-kept-on-failure", J+"imports.service.mts", "      this.claims.delete(claimKey); // nothing was queued: the client may retry\n", "", ["imports"]),
 ("s-other-tenant-visible", J+"imports.service.mts", "if ((job.data as TenantJob).tenant !== tenant) return undefined;", "", ["imports"]),
 ("s-any-job-visible", J+"imports.service.mts", 'if (job === undefined || job.name !== "import-orders") return undefined;', "if (job === undefined) return undefined;", ["imports"]),
 ("s-queued-label", J+"imports.service.mts", 'waiting: "queued"', 'waiting: "running"', ["imports"]),
 ("s-stored-dropped", J+"imports.service.mts", "stored: (job.result as { stored: number }).stored", "stored: 0", ["imports"]),
 ("c-http-code-201", J+"imports.controller.mts", "@HttpCode(HttpStatus.ACCEPTED)", "@HttpCode(HttpStatus.CREATED)", ["imports"]),
 ("c-no-location", J+"imports.controller.mts", "    res.location(`/imports/${id}`);\n", "", ["imports"]),
 ("c-no-replayed-header", J+"imports.controller.mts", '    if (replayed) res.set("idempotent-replayed", "true");\n', "", ["imports"]),
 ("c-no-405-root", J+"imports.controller.mts", '  @All()\n  otherOnRoot(): never {\n    throw new MethodNotAllowed("POST");\n  }\n', "", ["imports"]),
 ("d-rows-max-1001", J+"imports.dto.mts", ".max(1000)", ".max(1001)", ["imports"]),
 ("d-rows-min-0", J+"imports.dto.mts", ".min(1).max(1000)", ".min(0).max(1000)", ["imports"]),
 ("d-key-min-1", J+"imports.dto.mts", "{8,64}", "{1,64}", ["imports"]),
 ("d-key-max-65", J+"imports.dto.mts", "{8,64}", "{8,65}", ["imports"]),
 ("p-no-tenant-reentry", J+"import.processor.mts", "return runAsTenant(this.tenants, data.tenant, async () => {\n      const parsed = [];", "return (async () => {\n      const parsed = [];", ["imports", "order-stored"], J+"import.processor.mts", "      return { stored: parsed.length };\n    });", "      return { stored: parsed.length };\n    })();"),
 ("p-receipt-no-tenant", J+"import.processor.mts", "return runAsTenant(this.tenants, data.tenant, async () => {\n      const order = await", "return (async () => {\n      const order = await", ["order-stored"], J+"import.processor.mts", "        lines: order.lines.length });\n    });", "        lines: order.lines.length });\n    })();"),
 ("p-page-size-1", J+"import.processor.mts", "pageSize = 100", "pageSize = 1", ["imports"]),
 ("p-page-size-dropped-rows", J+"import.processor.mts", "const end = start + pageSize;", "const end = start + pageSize - 1;", ["imports"]),
 ("p-stored-count", J+"import.processor.mts", "return { stored: parsed.length };", "return { stored: data.rows.length + 1 };", ["imports"]),
 ("p-receipt-gone-ignored", J+"import.processor.mts", 'if (order === undefined) throw new AppError("INVALID_INPUT", "order is gone");', "", ["order-stored"]),
 ("n-lease-not-released", J+"nightly-export.mts", "      await lease.release();\n", "", ["nightly-export"]),
 ("n-skip-branch-off", J+"nightly-export.mts", "if (lease === undefined) {", "if (false as boolean) {", ["nightly-export"]),
 ("n-first-tenant-only", J+"nightly-export.mts", "for (const tenant of Object.keys(this.settings.known)) {", "for (const tenant of Object.keys(this.settings.known).slice(0, 1)) {", ["nightly-export"]),
 ("n-no-rename", J+"nightly-export.mts", "    await rename(partial, target);\n", "", ["nightly-export"]),
 ("n-count-newlines-off", J+"nightly-export.mts", "if (byte === 10) lines += 1;", "if (byte === 13) lines += 1;", ["nightly-export"]),
 ("n-cron-3am", J+"nightly-export.mts", 'cron: "0 2 * * *"', 'cron: "0 3 * * *"', ["nightly-export"]),
 ("n-timezone-dropped", J+"nightly-export.mts", '{ name: NIGHTLY.name, timeZone: "UTC" }', "{ name: NIGHTLY.name }", ["nightly-export"]),
 ("n-ttl-short", J+"nightly-export.mts", "ttlMs: 30 * 60_000", "ttlMs: 1", ["nightly-export"]),
 ("e-listener-name", J+"order-stored.listener.mts", '@OnEvent("order.stored")', '@OnEvent("order.saved")', ["order-stored"]),
 ("e-fixed-tenant", J+"order-stored.listener.mts", "const tenant = this.tenants.current();", 'const tenant = "t-acme";', ["order-stored"]),
 ("e-emit-removed", "api-nest/src/orders/orders.service.mts", '      this.events.emit("order.stored", { ref: order.ref });\n', "", ["order-stored"]),
 ("e-emit-outside-aftercommit", "api-nest/src/orders/orders.service.mts", '    this.transactions.afterCommit(() => {\n      this.logger.info("order placed", { ref: order.ref });\n      // in-process and best effort: a crash right here loses it (Section 5.8.5)\n      this.events.emit("order.stored", { ref: order.ref });\n    });', '    this.transactions.afterCommit(() => {\n      this.logger.info("order placed", { ref: order.ref });\n    });\n    this.events.emit("order.stored", { ref: order.ref });', ["order-stored", "orders-service"]),
 ("m-queue-not-closed", J+"jobs.module.mts", "    await this.queue.close();\n", "", ["jobs-shutdown"]),
 ("m-lock-db-not-closed", J+"jobs.module.mts", "    if (this.lockDb?.isOpen === true) this.lockDb.close();\n", "", ["nightly-export", "jobs-shutdown"]),
 ("m-schedule-module-removed", J+"jobs.module.mts", "imports: [ScheduleModule.forRoot(), OrdersModule],", "imports: [OrdersModule],", ["nightly-export"]),
 ("m-memory-lock-always", J+"jobs.module.mts", "db === undefined ? createMemoryLock() : createSqliteLock(db),", "createMemoryLock(),", ["nightly-export"]),
 ("m-default-concurrency-1", J+"jobs.module.mts", "concurrency: 2, attempts: 3", "concurrency: 1, attempts: 3", ["imports", "order-stored"]),
 ("a-imports-body-parser-missing", "api-nest/src/app.module.mts", '        { path: "imports", method: RequestMethod.POST },\n', "", ["app-module"]),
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
        code, out = sh(f"timeout -k 3 150 node --test --test-timeout=25000 {files}", 170)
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
