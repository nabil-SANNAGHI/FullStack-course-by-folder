// file: examples/5.3/exercises/ex-cycle/check-cycle.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-cycle.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./cycle.mts");
const { extracted, forward } = await load<Exercise>(import.meta.dirname, "cycle.mjs");

async function behaviour(variant: typeof forward) {
  const app = await NestFactory.create(variant.root, {
    logger: false,
    abortOnError: false,
  });
  try {
    return [
      app.get(variant.orders).count(),
      app.get(variant.invoices).total(),
      app.get(variant.orders).summary(),
    ];
  } finally {
    await app.close();
  }
}
const want = JSON.stringify([3, 30, "3 orders, total 30"]);
const asks = (from: object, to: object): boolean =>
  ((Reflect.getMetadata("design:paramtypes", from) ?? []) as unknown[]).includes(to);

await test("forward boots and answers 3, 30 and the summary", async () =>
  JSON.stringify(await behaviour(forward)) === want);
await test("extracted boots and answers the same", async () =>
  JSON.stringify(await behaviour(extracted)) === want);
await test("extracted: the classes no longer ask each other", () =>
  forward.root !== extracted.root &&
  !asks(extracted.orders, extracted.invoices) &&
  !asks(extracted.invoices, extracted.orders));
await test("the two variants are different classes", () =>
  forward.orders !== extracted.orders && forward.invoices !== extracted.invoices);
finish(
  "the cycle is broken with forwardRef and by a third provider, same behaviour",
  "ex-cycle: break the cycle twice and keep the behaviour",
);
