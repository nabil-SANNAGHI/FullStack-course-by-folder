// file: examples/5.4/exercises/ex-patch/check-patch.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-patch.
import "reflect-metadata";
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./patch.mts");
const { Orders, Unpiped, Mixed, Other, hasPipes, patchBody } =
  await load<Exercise>(import.meta.dirname, "patch.mjs");

const patch = (base: string, body: string) =>
  send(`${base}/orders/A-1`, "PATCH", body);
const code = (text: string): unknown =>
  (JSON.parse(text) as { error?: { code?: string } }).error?.code;

await test("patchBody accepts {} and a partial body", () => {
  const empty = patchBody["~standard"].validate({});
  const some = patchBody["~standard"].validate({ qty: 3 });
  return Promise.resolve(empty).then((a) => Promise.resolve(some).then((b) =>
    a.issues === undefined && b.issues === undefined));
});
await test("PATCH {\"qty\":3} answers 200 with that body", () =>
  using([Orders], async (base) => {
    const res = await patch(base, '{"qty":3}');
    return res.status === 200 && res.text === '{"ref":"A-1","body":{"qty":3}}';
  }));
await test("PATCH {\"qty\":0} answers 400 with the code INVALID_PATCH", () =>
  using([Orders], async (base) => {
    const res = await patch(base, '{"qty":0}');
    return res.status === 400 && code(res.text) === "INVALID_PATCH";
  }));
await test("PATCH drops an unknown key", () =>
  using([Orders], async (base) =>
    (await patch(base, '{"qty":3,"role":"admin"}')).text
      === '{"ref":"A-1","body":{"qty":3}}'));
const bodies: [string, number][] = [
  ['{"ref":""}', 400], ['{"ref":"A"}', 200], ['{"qty":1}', 200], ['{"qty":0}', 400],
  [`{"note":"${"n".repeat(80)}"}`, 200], [`{"note":"${"n".repeat(81)}"}`, 400],
];
await test("the limits of orderBody hold in patchBody (ref, qty 1, note 80)", () =>
  using([Orders], async (base) => {
    for (const [body, status] of bodies) {
      if ((await patch(base, body)).status !== status) return false;
    }
    return true;
  }));
await test("the guard is true for Orders.patch", () =>
  Promise.resolve(hasPipes(Orders, "patch") === true));
await test("the guard is false for Unpiped.open (a schema and no pipe)", () =>
  Promise.resolve(hasPipes(Unpiped, "open") === false));
await test("the guard is true for a fully piped method (Other.create)", () =>
  Promise.resolve(hasPipes(Other, "create") === true));
await test("the guard is false when one schema parameter has no pipe (Mixed)", () =>
  Promise.resolve(hasPipes(Mixed, "mixed") === false));
await test("the guard is false for a method with no schema parameter", () =>
  Promise.resolve(hasPipes(Unpiped, "none") === false));
finish(
  "a partial schema, a coded pipe and a guard that sees a missing pipe",
  "ex-patch: patchBody, the pipe on PATCH /orders/:ref, and hasPipes",
);
