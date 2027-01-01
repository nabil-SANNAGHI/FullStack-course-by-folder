// file: examples/5.8/exercises/ex-replay/check-replay.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-replay. The service and the
// response are fakes that record what is done to them; nothing listens on a port.
import type {
  ImportView,
} from "../../../../acme-orders/api-nest/src/jobs/imports.dto.mts";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./replay.mts");
const { acceptImport } = await load<Exercise>(import.meta.dirname, "replay.mjs");

const body = { rows: [{ ref: "r-1" }] };

function fakes(replayed: boolean, view?: ImportView) {
  const calls: string[] = [];
  const keys: string[] = [];
  const res = {
    codes: [] as number[], headers: {} as Record<string, string>, where: "",
    status(code: number) { this.codes.push(code); return this; },
    location(url: string) { this.where = url; return this; },
    set(name: string, value: string) { this.headers[name] = value; return this; },
  };
  const imports = {
    async submit(key: string) {
      calls.push("submit");
      keys.push(key);
      return { id: "j-1", replayed };
    },
    async status() { calls.push("status"); return view; },
  };
  return { calls, keys, res, imports };
}
const run = async (replayed: boolean, view?: ImportView) => {
  const f = fakes(replayed, view);
  const out = await acceptImport(f.imports, "key-12345", body, f.res);
  return { ...f, out };
};
const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

await test("a new import is 202 queued, with Location, and reads no status",
  async () => {
    const r = await run(false);
    return same(r.res.codes, [202]) && same(r.out, { id: "j-1", status: "queued" })
      && r.res.where === "/imports/j-1" && same(r.res.headers, {})
      && same(r.calls, ["submit"]) && same(r.keys, ["key-12345"]);
  });

await test("a replay of a succeeded import is 200 with the stored count", async () => {
  const r = await run(true, { id: "j-1", status: "succeeded", attempts: 1, stored: 3 });
  return same(r.res.codes, [200])
    && same(r.out, { id: "j-1", status: "succeeded", stored: 3 })
    && r.res.headers["idempotent-replayed"] === "true" && r.res.where === "/imports/j-1";
});

await test("a stored count of 0 is still sent", async () => {
  const r = await run(true, { id: "j-1", status: "succeeded", attempts: 1, stored: 0 });
  return same(r.out, { id: "j-1", status: "succeeded", stored: 0 });
});

await test("a replay of a failed import is 200 with the error", async () => {
  const r = await run(true, { id: "j-1", status: "failed", attempts: 3, error: "boom" });
  return same(r.res.codes, [200])
    && same(r.out, { id: "j-1", status: "failed", error: "boom" });
});

await test("a replay of a running import is 202 with its status", async () => {
  const r = await run(true, { id: "j-1", status: "running", attempts: 1 });
  return same(r.res.codes, [202]) && same(r.out, { id: "j-1", status: "running" })
    && r.res.headers["idempotent-replayed"] === "true";
});

await test("a replay of a queued import is 202 queued", async () => {
  const r = await run(true, { id: "j-1", status: "queued", attempts: 0 });
  return same(r.res.codes, [202]) && same(r.out, { id: "j-1", status: "queued" });
});

await test("a replay whose job is not found is 202 queued", async () => {
  const r = await run(true, undefined);
  return same(r.res.codes, [202]) && same(r.out, { id: "j-1", status: "queued" })
    && same(r.calls, ["submit", "status"]);
});

await test("a refusal of the service reaches the caller before the response is used",
  async () => {
    const f = fakes(false);
    f.imports.submit = async () => { throw new Error("key reused"); };
    const error = await acceptImport(f.imports, "key-12345", body, f.res)
      .catch((e: unknown) => e);
    return error instanceof Error && error.message === "key reused"
      && f.res.codes.length === 0 && f.res.where === "";
  });

finish("a replay of a finished import answers 200 with its outcome",
  "ex-replay: answer a replayed import with what the job is now");
