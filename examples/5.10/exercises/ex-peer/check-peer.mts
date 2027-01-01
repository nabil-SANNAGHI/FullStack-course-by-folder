// file: examples/5.10/exercises/ex-peer/check-peer.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-peer.
import { caught, finish, load, NONE, test } from "../harness.mts";

type Exercise = typeof import("./peers.mts");
const { blockers, satisfies } = await load<Exercise>(import.meta.dirname, "peers.mts");

await test("caret: the same major, from the base up", () =>
  satisfies("^11.0.0", "11.2.16") && satisfies("^11.0.0", "11.0.0")
    && !satisfies("^11.0.0", "12.0.0") && !satisfies("^11.0.0", "10.9.9"));

await test("caret: the minor and the patch of the base count", () =>
  !satisfies("^11.3.0", "11.2.99") && !satisfies("^11.2.16", "11.2.15")
    && satisfies("^11.2.16", "11.2.16") && satisfies("^11.2.16", "11.9.0"));

await test("numbers, not text: 12.10.0 is above 12.9.0", () =>
  satisfies("^12.9.0", "12.10.0") && !satisfies("^12.10.0", "12.9.0"));

await test("tilde: the same minor", () =>
  satisfies("~12.8.0", "12.8.5") && !satisfies("~12.8.0", "12.9.0")
    && !satisfies("~12.8.1", "12.8.0") && !satisfies("~12.8.0", "13.8.0"));

await test("a pair of comparators: both must hold", () =>
  satisfies(">=6.0.0 <7.0.0", "6.0.3") && !satisfies(">=6.0.0 <7.0.0", "7.1.2")
    && !satisfies(">=6.0.0 <7.0.0", "5.9.9") && !satisfies(">=6.0.0 <7.0.0", "7.0.0"));

await test(">= includes the base and < excludes it", () =>
  satisfies(">=6.0.0", "6.0.0") && !satisfies("<6.0.0", "6.0.0")
    && satisfies("<6.0.0", "5.9.9") && !satisfies(">=6.0.1", "6.0.0"));

await test(">= alone has no upper limit", () =>
  satisfies(">=6.0.0", "9.9.9") && satisfies(">=6.0.0", "6.5.0"));

await test("|| means either", () =>
  satisfies("^11.0.0 || ^12.0.0", "12.8.0") && satisfies("^11.0.0 || ^12.0.0", "11.2.16")
    && !satisfies("^11.0.0 || ^12.0.0", "13.0.0")
    && !satisfies("^11.0.0 || ^12.0.0", "10.0.0"));

await test("a bare version is the pin: exactly that one", () =>
  satisfies("6.0.3", "6.0.3") && !satisfies("6.0.3", "6.0.4")
    && !satisfies("6.0.3", "6.0.2")
    && !satisfies("6.0.3", "6.1.3") && !satisfies("6.0.3", "7.0.3"));

await test("anything else is a RangeError", async () => {
  for (const range of ["latest", "^1.2", "^1.2.3x", "v^1.2.3", ">1.2.3", "^1.2.3-beta"]) {
    const got = await caught(Promise.resolve().then(() => satisfies(range, "1.2.3")));
    if (got === NONE || !(got instanceof RangeError)) return false;
  }
  return true;
});

await test("blockers: the peers the installed version breaks, in order", () =>
  blockers(
    { typescript: ">=5.0.0 <7.0.0", "@nestjs/core": "^11.0.0", zod: "^3.0.0",
      pino: "^9.0.0" },
    { typescript: "7.1.2", "@nestjs/core": "12.8.0", zod: "3.4.0", pino: "10.4.0" },
  ).join() === "typescript,@nestjs/core,pino");

await test("blockers: none, and a peer that is not installed is skipped", () =>
  blockers({ a: "^1.0.0", b: "^2.0.0" }, { a: "1.5.0" }).length === 0);

finish("a peer range is a few comparators; the check names who blocks the upgrade",
  "ex-peer: does the installed version satisfy the peer range, and who blocks");
