// file: examples/5.1/exercises/ex-drain/check-drain.mjs
// Usage (repository root): node examples/5.1/exercises/ex-drain/check-drain.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-drain).
// Each call of provesDrain serves its own Express app on port 0, loopback only, and
// closes it. The three drains below are the references the test is tried against.
import { drainServer } from "../../../../acme-orders/server/src/http/drain.mts";
import { finish, load, test } from "../harness.mjs";

const { provesDrain } = await load(import.meta.dirname, "drain-test.mts");
const proper = async (server, health) => {
  health.markDraining();
  await drainServer(server, { timeoutMs: 5_000 });
};
const cuts = async (server, health) => {
  health.markDraining();
  server.close();
  server.closeAllConnections();
};
const silent = (server) => drainServer(server, { timeoutMs: 5_000 });
const run = async (drain) => {
  try {
    return await provesDrain(drain);
  } catch {
    return "threw";
  }
};
test("markDraining and drainServer: the test returns true", await run(proper) === true);
test("a drain that cuts at once: false (the request in flight is lost)",
  await run(cuts) === false);
test("a drain that never marks the service draining: false (no connection: close)",
  await run(silent) === false);
test("the test can be run again: a second proper drain is true too",
  await run(proper) === true);
finish("provesDrain: true for a proper drain, false for the two broken ones",
  "provesDrain: in-flight request finishes; the later one gets connection: close");
