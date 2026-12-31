// file: examples/5.8/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.8.14): semantic changes
// the generator of ../mutate.mjs does not invent (a different counter, a moved check, a
// wrong header, a dropped option). Each has a class and one or more exact text edits; an
// edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.8/solutions";
const CAP = `${S}/ex-cap/capped-queue.mts`;
const PRI = `${S}/ex-priority/priority-queue.mts`;
const REN = `${S}/ex-renew/renewable-lock.mts`;
const TCK = `${S}/ex-tick/ticks.mts`;
const PAG = `${S}/ex-failed-page/failed-page.mts`;
const REP = `${S}/ex-replay/replay.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(CAP, "counts", ["waiting.length >= cap", "records.size >= cap"]),
  m(CAP, "counts", ["waiting.length >= cap", "pending >= cap"]),
  m(CAP, "counts", ["waiting.length >= cap", "waiting.length + 1 >= cap"]),
  m(CAP, "error", ["throw new QueueFullError(cap);", "throw new Error(\"the queue is full\");"]),
  m(CAP, "error", ["this.maxWaiting = maxWaiting;", "this.maxWaiting = 0;"]),
  m(CAP, "error", ["    this.name = \"QueueFullError\";\n", ""]),
  m(CAP, "order", ["      const existing = given === undefined ? undefined : records.get(given);\n      if (existing !== undefined) return info(existing) as JobInfo<typeof data>;\n      const cap = options.maxWaiting;\n      if (cap !== undefined && waiting.length >= cap) throw new QueueFullError(cap);\n", "      const cap = options.maxWaiting;\n      if (cap !== undefined && waiting.length >= cap) throw new QueueFullError(cap);\n      const existing = given === undefined ? undefined : records.get(given);\n      if (existing !== undefined) return info(existing) as JobInfo<typeof data>;\n"]),
  m(CAP, "order", ["      if (cap !== undefined && waiting.length >= cap) throw new QueueFullError(cap);\n", ""], ["      waiting.push(record);\n", "      waiting.push(record);\n      if (cap !== undefined && waiting.length > cap) throw new QueueFullError(cap);\n"]),
  m(CAP, "order", ["      const cap = options.maxWaiting;\n", "      const cap = options.maxWaiting;\n      const spent = given ?? `job-${(sequence += 1)}`;\n      void spent;\n"], ["      const id = given ?? `job-${(sequence += 1)}`;", "      const id = given ?? `job-${sequence}`;"]),
  m(CAP, "order", ["      if (closed) throw new Error(\"the queue is closed\");\n", ""]),
  m(CAP, "equivalent form", ["if (cap !== undefined && waiting.length >= cap) throw", "if (waiting.length >= (cap ?? Infinity)) throw"]),
  m(PRI, "order", ["waiting.splice(at, 0, record);", "waiting.splice(at + 1, 0, record);"]),
  m(PRI, "order", ["      const at = waiting.findIndex((other) => other.priority > priority);\n      if (at === -1) waiting.push(record);\n      else waiting.splice(at, 0, record);\n", "      waiting.push(record);\n      waiting.sort((a, b) => a.priority - b.priority);\n"]),
  m(PRI, "order", ["      const at = waiting.findIndex((other) => other.priority > priority);\n      if (at === -1) waiting.push(record);\n      else waiting.splice(at, 0, record);\n", "      waiting.unshift(record);\n      waiting.sort((a, b) => a.priority - b.priority);\n"]),
  m(PRI, "order", ["      const at = waiting.findIndex((other) => other.priority > priority);\n      if (at === -1) waiting.push(record);\n      else waiting.splice(at, 0, record);\n", "      const at = waiting.findLastIndex((other) => other.priority <= priority);\n      waiting.splice(at + 1, 0, record);\n"]),
  m(PRI, "priority", ["id, name, data, state: \"waiting\", attempts: 0, priority,", "id, name, data, state: \"waiting\", attempts: 0, priority: 0,"]),
  m(PRI, "priority", ["addOptions.priority ?? 0", "addOptions.priority || 0"]),
  m(PRI, "priority", ["other.priority > priority", "other.priority > Math.abs(priority)"]),
  m(PRI, "priority", ["other.priority > priority", "priority < other.priority + 1"]),
  m(REN, "holder", ["if (current?.holder !== holder || current.expiresAt <= now()) return false;", "if (current === undefined || current.expiresAt <= now()) return false;"]),
  m(REN, "expiry", ["if (current?.holder !== holder || current.expiresAt <= now()) return false;", "if (current?.holder !== holder) return false;"]),
  m(REN, "expiry", ["current.expiresAt = now() + extraMs;", "current.expiresAt += extraMs;"]),
  m(REN, "expiry", ["current.expiresAt = now() + extraMs;", "current.expiresAt = now() + 10;"]),
  m(REN, "expiry", ["current.expiresAt = now() + extraMs;", "current.expiresAt = Math.max(current.expiresAt, now() + extraMs);"]),
  m(REN, "result", ["          return true;\n        },\n      };", "          return false;\n        },\n      };"]),
  m(REN, "name", ["const current = held.get(name);\n          if (current?.holder", "const current = [...held.values()].find((x) => x.holder === holder);\n          if (current?.holder"]),
  m(REN, "release", ["if (held.get(name)?.holder === holder) held.delete(name);", "held.delete(name);"]),
  m(REN, "release", ["if (held.get(name)?.holder === holder) held.delete(name);", "if (held.get(name)?.holder === holder) held.get(name)!.expiresAt = 0;"]),
  m(TCK, "guard", ["    if (running) return;\n    running = true;\n", "    running = true;\n"]),
  m(TCK, "guard", ["    if (running) return;\n", "    if (running) return run();\n"]),
  m(TCK, "guard", ["    } finally {\n      running = false;\n    }", "    } finally {\n      running = running;\n    }"]),
  m(TCK, "guard", ["    } finally {\n      running = false;\n    }", "    }"], ["    try {\n      await run();\n    } catch", "    try {\n      await run();\n      running = false;\n    } catch"]),
  m(TCK, "guard", ["      onError(error);\n", ""]),
  m(TCK, "guard", ["      onError(error);\n", "      onError(error);\n      throw error;\n"]),
  m(TCK, "guard", ["      onError(error);\n", "      onError(error);\n      onError(error);\n"]),
  m(TCK, "guard", ["    try {\n      await run();\n    } catch", "    try {\n      void run();\n    } catch"]),
  m(TCK, "wiring", ["    return this.guardedPoll();", "    return this.work.poll();"]),
  m(TCK, "wiring", ["guardTick(() => work.poll(), (error) => {\n      this.errors.push(error);\n    });", "guardTick(() => work.poll(), () => {});"]),
  m(TCK, "wiring", ["guardTick(() => work.poll(), (error) => {", "guardTick(() => work.report(), (error) => {"]),
  m(TCK, "wiring", ["    return this.work.report();", "    return this.work.poll();"]),
  m(TCK, "name", ["@Interval(\"poll\", 3_600_000)", "@Interval(\"polls\", 3_600_000)"]),
  m(TCK, "name", ["{ name: \"report\", timeZone: \"UTC\", waitForCompletion: true }", "{ name: \"reports\", timeZone: \"UTC\", waitForCompletion: true }"]),
  m(TCK, "option", ["{ name: \"report\", timeZone: \"UTC\", waitForCompletion: true }", "{ name: \"report\", timeZone: \"UTC\", waitForCompletion: false }"]),
  m(TCK, "option", ["{ name: \"report\", timeZone: \"UTC\", waitForCompletion: true }", "{ name: \"report\", timeZone: \"UTC\" }"]),
  m(TCK, "option", ["{ name: \"report\", timeZone: \"UTC\", waitForCompletion: true }", "{ name: \"report\", waitForCompletion: true }"]),
  m(TCK, "option", ["@Cron(\"0 2 * * *\"", "@Cron(\"0 3 * * *\""]),
  m(TCK, "decorator", ["  @Interval(\"poll\", 3_600_000)\n", ""]),
  m(PAG, "cursor", ["start = at + 1;", "start = at;"]),
  m(PAG, "cursor", ["? { items, next: last.id }", "? { items, next: items[0]?.id ?? last.id }"]),
  m(PAG, "cursor", ["? { items, next: last.id }", "? { items, next: String(start + limit) }"]),
  m(PAG, "cursor", ["    if (at === -1) throw new AppError(\"INVALID_INPUT\", `no failed job ${after}`);\n", ""]),
  m(PAG, "cursor", ["    if (at === -1) throw new AppError(\"INVALID_INPUT\", `no failed job ${after}`);\n    start = at + 1;", "    start = at + 1;\n    if (at === -1) start = 0;"]),
  m(PAG, "limit", ["!Number.isInteger(limit) || ", ""]),
  m(PAG, "limit", ["limit < 1 || limit > 100", "limit < 1 || limit > 101"]),
  m(PAG, "limit", ["limit < 1 || limit > 100", "limit < 0 || limit > 100"]),
  m(PAG, "limit", ["limit < 1 || limit > 100", "limit < 1"]),
  m(PAG, "error", ["throw new AppError(\"INVALID_INPUT\", \"limit is a whole number from 1 to 100\");", "throw new Error(\"limit is a whole number from 1 to 100\");"]),
  m(PAG, "error", ["throw new AppError(\"INVALID_INPUT\", `no failed job ${after}`);", "throw new AppError(\"SAVE_FAILED\", `no failed job ${after}`);"]),
  m(PAG, "order", ["  const all = await queue.failed();", "  const all = [...(await queue.failed())].reverse();"]),
  m(PAG, "order", ["  const all = await queue.failed();", "  const all = [...(await queue.failed())].sort((a, b) => a.id < b.id ? -1 : 1);"]),
  m(PAG, "more", ["start + limit < all.length", "items.length === limit"]),
  m(PAG, "more", ["start + limit < all.length", "all.length > limit"]),
  m(PAG, "page", ["all.slice(start, start + limit)", "all.slice(start, start + limit + 1)"]),
  m(REP, "status", ["  if (!replayed) {\n    res.status(202);\n    return { id, status: \"queued\" };\n  }\n", "  if (!replayed) return { id, status: \"queued\" };\n"]),
  m(REP, "status", ["res.status(200);\n    const { stored } = view;", "res.status(201);\n    const { stored } = view;"]),
  m(REP, "status", ["res.status(200);\n    const { error } = view;", "res.status(202);\n    const { error } = view;"]),
  m(REP, "status", ["  res.status(202);\n  return { id, status: view?.status ?? \"queued\" };", "  res.status(200);\n  return { id, status: view?.status ?? \"queued\" };"]),
  m(REP, "status", ["    res.status(200);\n    const { stored } = view;", "    const { stored } = view;"]),
  m(REP, "body", ["const { stored } = view;\n    return { id, status: view.status, ...(stored === undefined ? {} : { stored }) };", "return { id, status: view.status };"]),
  m(REP, "body", ["const { stored } = view;\n    return { id, status: view.status, ...(stored === undefined ? {} : { stored }) };", "return { id, status: \"queued\", stored: view.stored ?? 0 };"]),
  m(REP, "body", ["...(stored === undefined ? {} : { stored })", "...(stored ? { stored } : {})"]),
  m(REP, "body", ["const { error } = view;\n    return { id, status: view.status, ...(error === undefined ? {} : { error }) };", "return { id, status: view.status };"]),
  m(REP, "body", ["view?.status ?? \"queued\" }", "\"queued\" }"]),
  m(REP, "body", ["view?.status ?? \"queued\" }", "view?.status ?? \"running\" }"]),
  m(REP, "header", ["  res.set(\"idempotent-replayed\", \"true\");\n", ""]),
  m(REP, "header", ["res.set(\"idempotent-replayed\", \"true\");", "res.set(\"idempotent-replayed\", \"false\");"]),
  m(REP, "header", ["  res.location(`/imports/${id}`);\n  if (!replayed) {", "  if (!replayed) {\n    res.location(`/imports/${id}`);"]),
  m(REP, "header", ["res.location(`/imports/${id}`);", "res.location(`/imports/${id}/`);"]),
  m(REP, "read", ["  const view = await imports.status(id);\n  if (view?.status", "  const view = await imports.status(id);\n  void (await imports.status(id));\n  if (view?.status"]),
  m(REP, "read", ["  const { id, replayed } = await imports.submit(key, body);\n", "  const { id, replayed } = await imports.submit(key, body);\n  await imports.status(id);\n"]),
  m(REP, "key", ["await imports.submit(key, body)", "await imports.submit(key.toUpperCase(), body)"]),
].map((x, i) => ({ id: i + 1, ...x }));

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
