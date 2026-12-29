// Probe 04: Zod 4.6.7 shapes a validation middleware depends on.
import * as z from "zod";
console.log("zod", JSON.parse((await import("node:fs")).readFileSync(new URL("../../../node_modules/zod/package.json", import.meta.url))).version);
const query = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});
const show = (label, input) => {
  const r = query.safeParse(input);
  console.log(label, JSON.stringify(input), "->", r.success ? JSON.stringify(r.data)
    : JSON.stringify(r.error.issues.map(({ code, path, message }) => ({ code, path, message }))));
};
show("a", {});
show("b", { limit: "5" });
show("c", { limit: "" });
show("d", { limit: "abc" });
show("e", { limit: "1e2" });
show("f", { limit: "10.5" });
show("g", { limit: ["1", "2"] });
show("h", { limit: "101" });
show("i", { limit: "0x10" });
show("j", { limit: " 7 " });
show("k", { limit: "5", extra: "x" });
const strict = z.strictObject({ limit: z.coerce.number().int().default(20) });
const r = strict.safeParse({ limit: "5", extra: "x", other: 1 });
console.log("strictObject:", JSON.stringify(r.error.issues));
// error helpers
const bad = query.safeParse({ limit: "abc", cursor: 5 });
console.log("typeof flatten:", typeof bad.error.flatten, "| z.flattenError:", typeof z.flattenError, "| z.treeifyError:", typeof z.treeifyError, "| z.prettifyError:", typeof z.prettifyError);
console.log("flattenError:", JSON.stringify(z.flattenError(bad.error)));
console.log("treeifyError:", JSON.stringify(z.treeifyError(bad.error)));
console.log("prettifyError:\n" + z.prettifyError(bad.error));
console.log("error instanceof Error:", bad.error instanceof Error, bad.error.name, "| message is JSON:", bad.error.message.startsWith("["));
// transform with ctx.issues (adapter around a Result-returning parser)
const adapter = z.unknown().transform((input, ctx) => {
  if (typeof input === "object" && input !== null && "ok" in input) return input;
  ctx.issues.push({ code: "custom", message: "not an order", input });
  return z.NEVER;
});
console.log("adapter bad:", JSON.stringify(adapter.safeParse(5).error.issues));
console.log("adapter ok:", JSON.stringify(adapter.safeParse({ ok: 1 }).data));
// z.input versus z.output of the query schema
const x = query.parse({}); console.log("parse default:", JSON.stringify(x));
// params
const params = z.object({ ref: z.string().min(1).max(64) });
console.log("params empty:", JSON.stringify(params.safeParse({ ref: "" }).error.issues.map((i) => i.message)));
// path rendering
const nested = z.object({ lines: z.array(z.object({ qty: z.int().positive() })) });
console.log("nested path:", JSON.stringify(nested.safeParse({ lines: [{ qty: 0 }] }).error.issues.map((i) => i.path)));
// jit / async refine requires parseAsync
try { z.string().refine(async () => true).safeParse("x"); } catch (e) { console.log("async refine in safeParse:", e.constructor.name, e.message.slice(0, 70)); }
