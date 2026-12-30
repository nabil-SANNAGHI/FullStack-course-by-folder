// file: examples/5.3/exercises/ex-tokens/check-tokens.mts
// Usage: see tokens.mts and run-all.sh. SOLUTION=1 checks solutions/ex-tokens.
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { boots, finish, load, test } from "../harness.mts";
import { Bare, ByClass, ByInterface, BareApp, ClassApp, InterfaceApp } from "./given.mts";

type Exercise = typeof import("./tokens.mts");
const { prediction, Notifier, FixedApp } = await load<Exercise>(
  import.meta.dirname,
  "tokens.mjs",
);

function first(target: object): string {
  const types = Reflect.getMetadata("design:paramtypes", target) as
    | { name: string }[]
    | undefined;
  return types?.[0]?.name ?? "none";
}
const real = { ByClass: first(ByClass), ByInterface: first(ByInterface), Bare: first(Bare) };
const apps = { ClassApp, InterfaceApp, BareApp };
const failing: string[] = [];
for (const [name, root] of Object.entries(apps)) {
  if (!(await boots(root))) failing.push(name);
}

await test("paramtypes predicted for the three classes", () =>
  JSON.stringify(prediction.paramtypes) === JSON.stringify(real));
await test("the apps that fail to boot are predicted", () =>
  JSON.stringify([...prediction.failsToBoot].sort()) === JSON.stringify(failing));
await test("FixedApp boots", () => boots(FixedApp));
await test("the Notifier gets the mailer by token", async () => {
  const app = await NestFactory.create(FixedApp, { logger: false, abortOnError: false });
  try {
    return app.get(Notifier).mailer.send("ana") === "sent to ana";
  } finally {
    await app.close();
  }
});
finish(
  "paramtypes read, the interface-typed consumer fails, a token fixes it",
  "ex-tokens: predict design:paramtypes and the failing boot, then fix with a token",
);
