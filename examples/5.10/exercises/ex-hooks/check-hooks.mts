// file: examples/5.10/exercises/ex-hooks/check-hooks.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-hooks.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./hooks.mts");
const { hookLines, signalOwners } =
  await load<Exercise>(import.meta.dirname, "hooks.mts");

const lines = (trigger: "SIGTERM" | "SIGINT" | "close", inFlight: boolean): string =>
  hookLines(trigger, inFlight).join(" | ");

await test("SIGTERM: destroy, before, after", () =>
  lines("SIGTERM", false) ===
    "onModuleDestroy | beforeApplicationShutdown SIGTERM | "
    + "onApplicationShutdown SIGTERM");

await test("SIGINT names SIGINT", () =>
  lines("SIGINT", false) ===
    "onModuleDestroy | beforeApplicationShutdown SIGINT | onApplicationShutdown SIGINT");

await test("close has no signal name", () =>
  lines("close", false) ===
    "onModuleDestroy | beforeApplicationShutdown undefined | "
    + "onApplicationShutdown undefined");

await test("a request in flight finishes between the last two hooks", () =>
  lines("SIGTERM", true) === "onModuleDestroy | beforeApplicationShutdown SIGTERM | "
    + "handler finishing | onApplicationShutdown SIGTERM");

await test("the same between the last two hooks on close", () =>
  hookLines("close", true).indexOf("handler finishing") === 2);

await test("each call gives a new list", () =>
  hookLines("SIGTERM", false) !== hookLines("SIGTERM", false));

await test("hooks alone: one listener, no race", () => {
  const got = signalOwners({ hooks: true, coordinator: false });
  return got.listeners === 1 && got.race === false;
});

await test("the coordinator alone: one listener, no race", () => {
  const got = signalOwners({ hooks: false, coordinator: true });
  return got.listeners === 1 && got.race === false;
});

await test("two owners: two listeners, a race", () => {
  const got = signalOwners({ hooks: true, coordinator: true });
  return got.listeners === 2 && got.race === true;
});

await test("no owner: no listener, no race", () => {
  const got = signalOwners({ hooks: false, coordinator: false });
  return got.listeners === 0 && got.race === false;
});

finish("the hooks in order, and one signal owner",
  "ex-hooks: the order of the shutdown hooks and the number of signal owners");
