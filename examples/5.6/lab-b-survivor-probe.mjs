// file: examples/5.6/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled fixture of a scratch
// copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value` lines,
// one per observation, so that a mutant that behaves like the original prints the same
// lines. Run with `node --enable-source-maps`. Each observation is an input that the two
// scoped-variant tests do not use: the counters as the module leaves them at import, the
// own keys of instances built by hand (with the type of each value), `seen` after a
// reset, and the objects built by two requests.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Scope } = require("@nestjs/common");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const fixture = await load("test/scoped-fixture.mjs");
const { startPipeline } = await load("test/pipeline-helpers.mjs");
const { acme } = await load("test/tenant-helpers.mjs");
const { built, seen, chain, enhancers, resetCounts, ScopedTenant, ScopedController,
  UnrelatedController } = fixture;
const say = (name, value) => console.log(`${name}: ${value}`);
// the counters that are not zero, as `name=count` (`none` when all are)
const nonzero = () => Object.entries(built).filter(([, n]) => n !== 0)
  .map(([k, n]) => `${k}=${n}`).join(" ") || "none";

say("built at import", nonzero());
// 1. own keys of instances built by hand, and whether each is a plain data property
{
  const plain = (x) => Object.values(Object.getOwnPropertyDescriptors(x))
    .every((d) => d.writable && d.enumerable && d.configurable);
  const tenant = new ScopedTenant({ principal: { tenantId: "t-x" } });
  const { top } = chain(1);
  const [guard, interceptor] = enhancers(Scope.REQUEST, ScopedTenant).map((p) => p.useClass);
  for (const [name, x] of [
    ["ScopedTenant", tenant],
    ["Link", new top(tenant)],
    ["Guard", new guard(tenant)],
    ["Interceptor", new interceptor(tenant)],
    ["ScopedController", new ScopedController(tenant)],
  ]) {
    const type = (v) => (v === undefined ? "undefined" : typeof v);
    const keys = Object.entries(x).map(([k, v]) => `${k}:${type(v)}`);
    say(`${name} own keys`, `${keys.join(",")}, plain ${plain(x)}`);
  }
}
// 2. seen after a reset
seen.push("t-x");
resetCounts();
say("seen after resetCounts", seen.length);
// 3. two requests against chains whose classes are asked for in turn
async function twice(label, providers) {
  resetCounts();
  const after = [];
  const { base } = await startPipeline({ after: (f) => after.push(f) },
    [ScopedController, UnrelatedController], 10_000, {}, providers);
  for (let i = 0; i < 2; i++) await (await fetch(`${base}/scoped`, { headers: acme })).text();
  say(label, nonzero());
  for (const f of after) await f();
}
const { top, providers } = chain(2);
await twice("two requests, as built", [...providers, ...enhancers(Scope.REQUEST, top)]);
