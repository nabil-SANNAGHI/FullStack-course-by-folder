// file: examples/5.1/exercises/ex-trail/check-trail.mjs
// Usage (repository root): node examples/5.1/exercises/ex-trail/check-trail.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-trail).
// One server on port 0, loopback only, closed before the end.
import { finish, load, test } from "../harness.mjs";

const { buildApp, prediction } = await load(import.meta.dirname, "trail.mts");
const TRAIL = ["A", "M", "G1", "G2", "H", "S1", "Z"];
const trail = [];
const server = buildApp(trail).listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
try {
  const { port } = server.address();
  const status = (await fetch(`http://127.0.0.1:${port}/m/x`)).status;
  test("the app is the one printed: GET /m/x answers 200 with the trail A..Z",
    status === 200 && trail.join() === TRAIL.join());
  trail.length = 0;
  await fetch(`http://127.0.0.1:${port}/y`);
  test("GET /y skips the mount: A and Z only", trail.join() === "A,Z");
} finally {
  server.closeAllConnections();
  server.close();
}
test("prediction is an array of names", Array.isArray(prediction) &&
  prediction.every((name) => typeof name === "string"));
test("prediction is the trail of GET /m/x, in order",
  Array.isArray(prediction) && prediction.join() === TRAIL.join());
finish("the trail of GET /m/x is A, M, G1, G2, H, S1, Z",
  "prediction: the names the layers push for GET /m/x, in order");
