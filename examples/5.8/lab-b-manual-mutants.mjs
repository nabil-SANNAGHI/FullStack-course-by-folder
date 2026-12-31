// file: examples/5.8/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.8.12), in the form of
// lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does not make,
// because they touch a decorator, a constant, a regular expression, a string the
// tests compare, the claim map or the order of two statements. Each has a class and one
// or more exact text edits; an edit whose text is not in the file exactly once stops the
// listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.8.12).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const SERVICE = `${S}jobs/imports.service.mts`;
const CONTROLLER = `${S}jobs/imports.controller.mts`;
const DTO = `${S}jobs/imports.dto.mts`;
const PROCESSOR = `${S}jobs/import.processor.mts`;
const MODULE = `${S}jobs/jobs.module.mts`;
const APP = `${S}app.module.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // the service: claims, fingerprint, status
  m(SERVICE, "fingerprint of one row", ["JSON.stringify(body.rows)", "JSON.stringify(body.rows[0])"]),
  m(SERVICE, "claim key without tenant", ["const claimKey = `${tenant.length}:${tenant}${key}`;", "const claimKey = key;"]),
  m(SERVICE, "claim key not length-prefixed", ["const claimKey = `${tenant.length}:${tenant}${key}`;", "const claimKey = `${tenant}${key}`;"]),
  m(SERVICE, "claim after the await", ["    this.claims.set(claimKey, { id, fingerprint }); // no await since the check above\n", ""],
    ["        { jobId: id });\n    } catch", "        { jobId: id });\n      this.claims.set(claimKey, { id, fingerprint });\n    } catch"]),
  m(SERVICE, "claim kept on failure", ["      this.claims.delete(claimKey);\n", ""]),
  m(SERVICE, "tenant filter removed", ["    if ((job.data as TenantJob).tenant !== tenant) return undefined;\n", ""]),
  m(SERVICE, "job name filter removed", ["if (job === undefined || job.name !== IMPORT_JOB) return undefined;", "if (job === undefined) return undefined;"]),
  m(SERVICE, "label", ['waiting: "queued"', 'waiting: "running"']),
  m(SERVICE, "label", ['active: "running"', 'active: "queued"']),
  m(SERVICE, "label", ['completed: "succeeded"', 'completed: "done"']),
  m(SERVICE, "label", ['failed: "failed"', 'failed: "error"']),
  m(SERVICE, "stored dropped", ["      return { ...base, stored: (job.result as { stored: number }).stored };", "      return base;"]),
  m(SERVICE, "error dropped", ['    if (job.state === "failed") return { ...base, error: job.failedReason ?? "failed" };', '    if (job.state === "failed") return base;']),
  m(SERVICE, "error fallback", ['job.failedReason ?? "failed"', 'job.failedReason ?? "x"']),
  m(SERVICE, "job id not passed", ["        { jobId: id });", "        {});"]),
  m(SERVICE, "replay not flagged", ["return { id: claimed.id, replayed: true };", "return { id: claimed.id, replayed: false };"]),
  m(SERVICE, "conflict code", ['code: "IDEMPOTENCY_KEY_REUSED"', 'code: "CONFLICT"']),
  m(SERVICE, "job name", ['export const IMPORT_JOB = "import-orders";', 'export const IMPORT_JOB = "imports";']),
  m(SERVICE, "tenant not in the job", ["{ tenant, rows: body.rows }", '{ tenant: "t-acme", rows: body.rows }']),
  // the controller
  m(CONTROLLER, "status code", ["@HttpCode(HttpStatus.ACCEPTED)", "@HttpCode(HttpStatus.CREATED)"]),
  m(CONTROLLER, "location dropped", ["    res.location(`/imports/${id}`);\n", ""]),
  m(CONTROLLER, "location wrong", ["res.location(`/imports/${id}`);", "res.location(`/import/${id}`);"]),
  m(CONTROLLER, "replay header dropped", ['    if (replayed) res.set("idempotent-replayed", "true");\n', ""]),
  m(CONTROLLER, "replay header always", ['if (replayed) res.set("idempotent-replayed", "true");', 'res.set("idempotent-replayed", "true");']),
  m(CONTROLLER, "405 on the root removed", ['  @All()\n  otherOnRoot(): never {\n    throw new MethodNotAllowed("POST");\n  }\n\n', ""]),
  m(CONTROLLER, "405 on the id removed", ['\n  @All(":id")\n  otherOnId(): never {\n    throw new MethodNotAllowed("GET");\n  }\n', ""]),
  m(CONTROLLER, "allow wrong", ['throw new MethodNotAllowed("POST");', 'throw new MethodNotAllowed("GET");']),
  m(CONTROLLER, "allow wrong", ['throw new MethodNotAllowed("GET");', 'throw new MethodNotAllowed("POST");']),
  m(CONTROLLER, "header name", ['@Headers("idempotency-key")', '@Headers("x-idempotency-key")']),
  m(CONTROLLER, "key not checked", ["const key = idempotencyKey.safeParse(header);", "const key = idempotencyKey.safeParse(header ?? \"missing-key\");"]),
  m(CONTROLLER, "body schema dropped", ["@Body({ schema: importBody }) body: ImportBodyDto,", "@Body() body: ImportBodyDto,"]),
  // the DTO
  m(DTO, "limit", [".min(1).max(1000)", ".min(0).max(1000)"]),
  m(DTO, "limit", [".min(1).max(1000)", ".min(2).max(1000)"]),
  m(DTO, "limit", [".min(1).max(1000)", ".min(1).max(999)"]),
  m(DTO, "limit", [".min(1).max(1000)", ".min(1).max(1001)"]),
  m(DTO, "limit", [".min(1).max(1000)", ".min(1)"]),
  m(DTO, "row shape dropped", ["z.array(z.record(z.string(), z.unknown()))", "z.array(z.unknown())"]),
  m(DTO, "key length", ["{8,64}", "{7,64}"]),
  m(DTO, "key length", ["{8,64}", "{9,64}"]),
  m(DTO, "key length", ["{8,64}", "{8,65}"]),
  m(DTO, "key length", ["{8,64}", "{8,63}"]),
  m(DTO, "key alphabet", ["[A-Za-z0-9_-]", "[A-Za-z0-9_ -]"]),
  m(DTO, "key anchors", ["/^[A-Za-z0-9_-]{8,64}$/", "/[A-Za-z0-9_-]{8,64}/"]),
  // the processor
  m(PROCESSOR, "tenant box removed", ["    return runAsTenant(this.tenants, job, async () => {\n      const parsed: SupplierOrder[] = [];",
    "    return (async () => {\n      const parsed: SupplierOrder[] = [];"],
    ["      return { stored: parsed.length };\n    });", "      return { stored: parsed.length };\n    })();"]),
  m(PROCESSOR, "rows placed one by one", ["      await this.orders.placeMany(parsed); // one unit: all rows, or none", "      for (const row of parsed) await this.orders.place(row);"]),
  m(PROCESSOR, "rows not validated", ["for await (const row of supplierOrders(feedOf(job.data.rows))) parsed.push(row);", "for (const row of job.data.rows) parsed.push(row as unknown as SupplierOrder);"]),
  m(PROCESSOR, "duplicate check removed", ["      for (const { ref } of parsed) {\n        if (refs.has(ref)) throw new AppError(\"INVALID_INPUT\", `ref ${ref} is twice`);\n        refs.add(ref);\n      }\n", ""]),
  m(PROCESSOR, "page size", ["pageSize = 100", "pageSize = 1"]),
  m(PROCESSOR, "page size", ["pageSize = 100", "pageSize = 1000"]),
  m(PROCESSOR, "handler name", ["this.queue.process<ImportJob>(IMPORT_JOB,", 'this.queue.process<ImportJob>("import",']),
  m(PROCESSOR, "stored count", ["return { stored: parsed.length };", "return { stored: job.data.rows.length };"]),
  // the module and the root module
  m(MODULE, "controller removed", ["      controllers: [ImportsController],\n", ""]),
  m(MODULE, "service removed", ["        ImportsService,\n", ""]),
  m(MODULE, "processor removed", ["        ImportProcessor,\n", ""]),
  m(MODULE, "close hook moved", ["  async onModuleDestroy(): Promise<void> {", "  async beforeApplicationShutdown(): Promise<void> {"]),
  m(MODULE, "close hook moved", ["  async onModuleDestroy(): Promise<void> {", "  async onApplicationShutdown(): Promise<void> {"]),
  m(MODULE, "queue not closed", ["    await this.queue.close();\n", ""]),
  m(MODULE, "lock file not closed", ["    if (this.lockDb?.isOpen === true) this.lockDb.close();\n", ""]),
  m(APP, "imports parser removed", ['        { path: "imports", method: RequestMethod.POST },\n', ""]),
  m(APP, "imports parser on GET", ['{ path: "imports", method: RequestMethod.POST }', '{ path: "imports", method: RequestMethod.GET }']),
  m(APP, "imports parser on the wrong path", ['{ path: "imports", method: RequestMethod.POST }', '{ path: "import", method: RequestMethod.POST }']),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-b-mutants.sh.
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
