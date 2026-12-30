// file: examples/5.4/exercises/ex-routes/check-routes.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-routes.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./routes.mts");
const { predictedBody, Swapped, Fixed } =
  await load<Exercise>(import.meta.dirname, "routes.mjs");

await test("the prediction matches what /swapped/export answers", () =>
  using([Swapped], async (base) =>
    (await send(`${base}/swapped/export`)).text === predictedBody));
await test("/fixed/export reaches `all`", () =>
  using([Fixed], async (base) =>
    (await send(`${base}/fixed/export`)).text === '{"export":true}'));
await test("/fixed/A-1 still reaches `one`", () =>
  using([Fixed], async (base) =>
    (await send(`${base}/fixed/A-1`)).text === '{"ref":"A-1"}'));
finish(
  "the literal route is declared before the parameter route",
  "ex-routes: predict the body, then declare `export` before `:ref`",
);
