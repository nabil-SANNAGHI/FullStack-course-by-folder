// file: examples/5.8/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.8.11), copied from
// examples/5.7/lab-a-manual-mutants.mjs (Section 5.7.11): the changes the generator of
// mutate.mjs does not make, because they touch a SQL text, a decorator, a module option,
// a constant, a call that is not an operator, or the lines Lab A added to the files of
// the order feature. Each has a class and one or more exact text edits; an edit whose
// text is not in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.8.11).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const QUEUE = `${S}jobs/memory-queue.mts`;
const LOCK = `${S}jobs/job-lock.mts`;
const TENANT = `${S}jobs/tenant-job.mts`;
const RECEIPT = `${S}jobs/receipt.processor.mts`;
const LISTENER = `${S}jobs/order-stored.listener.mts`;
const NIGHTLY = `${S}jobs/nightly-export.mts`;
const MODULE = `${S}jobs/jobs.module.mts`;
const SERVICE = `${S}orders/orders.service.mts`;
const ORDERS_MODULE = `${S}orders/orders.module.mts`;
const APP = `${S}app.module.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const EMIT = '      this.events.emit("order.stored", { ref: order.ref });\n';
export const MUTANTS = [
  // the memory queue
  m(QUEUE, "loop count", ["{ length: options.concurrency }", "{ length: 1 }"]),
  m(QUEUE, "loop count", ["{ length: options.concurrency }",
    "{ length: options.concurrency + 1 }"]),
  m(QUEUE, "option dropped", ["attempts: options.attempts,", "attempts: 1,"]),
  m(QUEUE, "option dropped", ["baseDelayMs: options.baseDelayMs,", "baseDelayMs: 0,"]),
  m(QUEUE, "option dropped", ["maxDelayMs: options.maxDelayMs,",
    "maxDelayMs: options.baseDelayMs,"]),
  m(QUEUE, "option dropped", ["signal: stop.signal,", ""]),
  m(QUEUE, "option dropped", ["...(options.random === undefined ? {} : { random: options.random }),", ""]),
  m(QUEUE, "close check moved", ["      if (closed) return undefined; // jobs still waiting are left: memory keeps no more\n      const next = waiting.shift();\n      if (next !== undefined) return next;",
    "      const next = waiting.shift();\n      if (next !== undefined) return next;\n      if (closed) return undefined;"]),
  m(QUEUE, "first reason", ["error.errors.at(-1)", "error.errors.at(0)"]),
  m(QUEUE, "result dropped", ["record.result = await retry(", "await retry("]),
  m(QUEUE, "reason dropped", ["      record.failedReason = last instanceof Error ? last.message : String(last);\n", ""]),
  m(QUEUE, "no handler passes", ['throw new AppError("INVALID_INPUT", `no handler for job ${record.name}`);', "return;"]),
  m(QUEUE, "snapshot dropped", ["const info = (record: Entry): JobInfo => ({ ...record });",
    "const info = (record: Entry): JobInfo => record;"]),
  m(QUEUE, "idle not released on close", ["      for (const resolve of idle.splice(0)) resolve(); // waiting jobs will not run\n", ""]),
  m(QUEUE, "dedupe off", ["if (existing !== undefined) return info(existing)",
    "if (false as boolean) return info(existing)"]),
  m(QUEUE, "id sequence", ["`job-${(sequence += 1)}`", "`job-${sequence}`"]),
  // the lock
  m(LOCK, "expiry boundary", ["current.expiresAt > now()", "current.expiresAt >= now()"]),
  m(LOCK, "release by anyone", ["if (held.get(name)?.holder === holder) held.delete(name);",
    "held.delete(name);"]),
  m(LOCK, "holder fixed", ["      const holder = randomUUID();\n      held.set(", '      const holder = "h";\n      held.set(']),
  m(LOCK, "ttl dropped", ["held.set(name, { holder, expiresAt: now() + ttlMs });",
    "held.set(name, { holder, expiresAt: now() });"]),
  m(LOCK, "SQL expiry boundary", ["WHERE job_locks.expires_at <= :now", "WHERE job_locks.expires_at < :now"]),
  m(LOCK, "SQL always takes", ["WHERE job_locks.expires_at <= :now", "WHERE true"]),
  m(LOCK, "SQL release by anyone", ['"DELETE FROM job_locks WHERE name = ? AND holder = ?"',
    '"DELETE FROM job_locks WHERE name = ? AND ? IS NOT NULL"']),
  m(LOCK, "SQL ttl dropped", ["expires: at + ttlMs", "expires: at"]),
  m(LOCK, "SQL holder fixed", ["      const holder = randomUUID();\n      const at = now();", '      const holder = "h";\n      const at = now();']),
  m(LOCK, "SQL name dropped", ["acquire.get({ name, holder", "acquire.get({ name: \"x\", holder"].map((x) => x.replace("acquire.get", "take.get"))),
  // the tenant helper
  m(TENANT, "default tenant", ['    throw new AppError("INVALID_INPUT", `job ${job.id} carries no tenant`);',
    '    return inTenant(context, "t-acme", work);']),
  m(TENANT, "empty id accepted", ['typeof tenant !== "string" || tenant === ""', 'typeof tenant !== "string"']),
  m(TENANT, "box not opened", ["  return context.run(() => {\n    context.resolve(tenant);\n    return work();\n  });",
    "  context.resolve(tenant);\n  return work();"]),
  m(TENANT, "tenant not resolved", ["    context.resolve(tenant);\n", ""]),
  // the receipt processor
  m(RECEIPT, "handler name", ['this.queue.process<ReceiptJob>("order-receipt"', 'this.queue.process<ReceiptJob>("order-receipts"']),
  m(RECEIPT, "tenant box removed", ["return runAsTenant(this.tenants, job, async () => {\n      const { tenant, ref } = job.data;",
    "return (async () => {\n      const { tenant, ref } = job.data;"],
    ["      this.logger.info(\"receipt sent\", { ref, tenant, lines: order.lines.length });\n    });",
      "      this.logger.info(\"receipt sent\", { ref, tenant, lines: order.lines.length });\n    })();"]),
  m(RECEIPT, "gone order accepted", ['      if (order === undefined) throw new AppError("INVALID_INPUT", "order is gone");\n', ""]),
  // the listener
  m(LISTENER, "event name", ['@OnEvent("order.stored")', '@OnEvent("order.saved")']),
  m(LISTENER, "fixed tenant", ["const tenant = this.tenants.current();", 'const tenant = "t-acme";']),
  m(LISTENER, "job name", ['this.queue.add<ReceiptJob>("order-receipt"', 'this.queue.add<ReceiptJob>("order-receipts"']),
  m(LISTENER, "ref dropped", ["{ tenant, ref: event.ref }", "{ tenant, ref: \"\" }"]),
  // the nightly export
  m(NIGHTLY, "cron changed", ['cron: "0 2 * * *"', 'cron: "0 3 * * *"']),
  m(NIGHTLY, "zone dropped", ['{ name: NIGHTLY.name, timeZone: "UTC" }', "{ name: NIGHTLY.name }"]),
  m(NIGHTLY, "name changed", ['name: "nightly-export"', 'name: "nightly"']),
  m(NIGHTLY, "ttl short", ["ttlMs: 30 * 60_000", "ttlMs: 1"]),
  m(NIGHTLY, "first tenant only", ["for (const tenant of Object.keys(this.settings.known)) {",
    "for (const tenant of Object.keys(this.settings.known).slice(0, 1)) {"]),
  m(NIGHTLY, "tenant box removed", ["counts[tenant] = await inTenant(this.tenants, tenant, work);",
    "counts[tenant] = await work();"]),
  m(NIGHTLY, "lock name", ["this.lock.acquire(NIGHTLY.name, NIGHTLY.ttlMs)", 'this.lock.acquire("other", NIGHTLY.ttlMs)']),
  m(NIGHTLY, "temporary file kept", ["const partial = `${target}.tmp`;", "const partial = target;"]),
  m(NIGHTLY, "file name", ["`${tenant}.ndjson`", "`${tenant}.json`"]),
  m(NIGHTLY, "directory not made", ["    await mkdir(this.dir, { recursive: true });\n", ""]),
  m(NIGHTLY, "error swallowed", ["      this.logger.error(\"nightly export failed\", { error });\n      throw error;",
    "      this.logger.error(\"nightly export failed\", { error });\n      return undefined;"]),
  // the module
  m(MODULE, "queue not closed", ["    await this.queue.close();\n", ""]),
  m(MODULE, "lock file not closed", ["    if (this.lockDb?.isOpen === true) this.lockDb.close();\n", ""]),
  m(MODULE, "schedule removed", ["imports: [ScheduleModule.forRoot(), OrdersModule],", "imports: [OrdersModule],"]),
  m(MODULE, "lock always memory", ["db === undefined ? createMemoryLock() : createSqliteLock(db),", "createMemoryLock(),"]),
  m(MODULE, "queue default", ["concurrency: 2, attempts: 3, baseDelayMs: 100, maxDelayMs: 2_000,",
    "concurrency: 1, attempts: 3, baseDelayMs: 100, maxDelayMs: 2_000,"]),
  m(MODULE, "options ignored", ["            ...options.queue,\n", ""]),
  m(MODULE, "export dir ignored", ["{ provide: EXPORT_DIR, useValue: options.exportDir }", "{ provide: EXPORT_DIR, useValue: undefined }"]),
  m(MODULE, "listener removed", ["        OrderStoredListener,\n", ""]),
  m(MODULE, "receipt processor removed", ["        ReceiptProcessor,\n", ""]),
  // the order feature and the root module
  m(SERVICE, "emit removed", [EMIT, ""]),
  m(SERVICE, "event name", ['this.events.emit("order.stored"', 'this.events.emit("order.saved"']),
  m(SERVICE, "payload", ['{ ref: order.ref });\n    });\n  }\n\n  // Several', '{ ref: "" });\n    });\n  }\n\n  // Several']),
  m(SERVICE, "emit outside afterCommit", [
    '    this.transactions.afterCommit(() => {\n      this.logger.info("order placed", { ref: order.ref });\n      // in-process and best effort: a crash right here loses it (Section 5.8.7)\n      this.events.emit("order.stored", { ref: order.ref });\n    });',
    '    this.transactions.afterCommit(() => {\n      this.logger.info("order placed", { ref: order.ref });\n    });\n    this.events.emit("order.stored", { ref: order.ref });']),
  m(ORDERS_MODULE, "emitter module removed", ["  imports: [EventEmitterModule.forRoot()],\n", ""]),
  m(APP, "jobs always on", ["...(jobs === undefined ? [] : [JobsModule.register(jobs)]),", "JobsModule.register(jobs),"]),
  m(APP, "jobs never on", ["...(jobs === undefined ? [] : [JobsModule.register(jobs)]),", ""]),
  m(APP, "jobs options dropped", ["JobsModule.register(jobs)]", "JobsModule.register()]"]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-a-mutants.sh.
function parses(file, text) {
  try {
    stripTypeScriptTypes(text);
    return true;
  } catch {
    return false;
  }
}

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
    const cut = (s) => (s.length > 60 ? `${s.trim().slice(0, 57).split("\n")[0]}...` : s.trim());
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: cut(from), to: to.trim() === "" ? "(deleted)" : cut(to),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  const text = change(mutant, readFileSync(join(root, mutant.file), "utf8"));
  if (!parses(mutant.file, text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
