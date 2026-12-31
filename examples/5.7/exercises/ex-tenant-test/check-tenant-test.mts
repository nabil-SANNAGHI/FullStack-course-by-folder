// file: examples/5.7/exercises/ex-tenant-test/check-tenant-test.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-tenant-test.
import { finish, load, test } from "../harness.mts";
import { correct, variants } from "./variants.mts";

type Exercise = typeof import("./tenant-test.mts");
const { isolated } = await load<Exercise>(import.meta.dirname, "tenant-test.mjs");

await test("the correct adapter passes", async () => (await isolated(correct)) === true);
const killed: string[] = [];
for (const [name, make] of Object.entries(variants)) {
  await test(`${name} is caught`, async () => {
    const caught = (await isolated(make)) === false;
    if (caught) killed.push(name);
    return caught;
  });
}
await test("a second run of the test gives the same answers", async () =>
  (await isolated(correct)) === true
    && (await isolated(variants["leakyGet"] ?? correct)) === false);
finish(
  `one test passes the correct adapter and kills all four leaks (${killed.length})`,
  "ex-tenant-test: write isolated(make): true for correct, false for each leak",
);
