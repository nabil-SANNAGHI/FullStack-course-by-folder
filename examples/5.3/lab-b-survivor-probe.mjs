// file: examples/5.3/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that the
// tests of Lab B do not use: the own keys of two instances, the `__injectable__` metadata
// of two classes, and the compiled `serve-nest` as a child on three inputs (a bad
// token, a crash at start below a file, a clean start and SIGTERM).
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
const { Test } = require("@nestjs/testing");
const dist = path.join(scratch, "api-nest/dist/api-nest");
const load = (file) => import(pathToFileURL(path.join(dist, file)));
const { AppModule } = await load("src/app.module.mjs");
const { CoreModule } = await load("src/core/core.module.mjs");
const { StoreModule } = await load("src/store/store.module.mjs");
const { StartupLog } = await load("src/startup/startup-log.service.mjs");
const { OrderParser } = await load("src/orders/order-parser.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { CONFIG, LOGGER } = await load("src/tokens.mjs");
const { silentLogger } = await import(
  pathToFileURL(path.join(scratch, "api-nest/dist/server/src/log/logger.mjs")));

const say = (name, value) => console.log(`${name}: ${value}`);
const TOKEN = "a-test-token-of-20-chars-or-more";
const dir = mkdtempSync(path.join(tmpdir(), "survivor-"));
const own = (instance) => Object.keys(instance).join(",");
const plain = (instance) => Object.values(Object.getOwnPropertyDescriptors(instance))
  .every((d) => d.writable && d.enumerable && d.configurable);
async function freePort() {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");
  return port;
}
try {
  // 1. the instances' own keys, and whether every descriptor is a plain data property
  const env = { API_TOKEN: TOKEN, DATA_DIR: dir };
  const store = { get: () => undefined, put: async () => {}, close: async () => {} };
  const app = await Test.createTestingModule({
    imports: [AppModule.register({ env, logger: silentLogger, store })],
  }).compile();
  const startup = app.get(StartupLog, { strict: false });
  say("StartupLog keys", `${own(startup)} plain ${plain(startup)}`);
  await app.close();
  const Closer = StoreModule.forRoot().providers[1];
  const owning = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env, logger: silentLogger }), StoreModule.forRoot()],
  }).compile();
  const closer = owning.get(Closer, { strict: false });
  say("StoreCloser keys", `${own(closer)} plain ${plain(closer)}`);
  await owning.close();

  // 1b. Lab A's survivors: a missing provider's error names the token by its
  // description, the service's own keys, and the file a ConfigError's first frame names
  const root = await Test.createTestingModule({
    imports: [AppModule.register({ env, logger: silentLogger, store })],
  }).compile();
  for (const [name, token] of [["CONFIG", CONFIG], ["LOGGER", LOGGER]]) {
    try {
      root.get(token, { strict: true });
    } catch (error) {
      say(`strict get ${name}`, String(error.message).split("\n")[0].replace(/ \(this.*/, ""));
    }
  }
  const service = root.get(OrdersService, { strict: false });
  say("OrdersService keys", `${own(service)} plain ${plain(service)}`);
  await root.close();
  try {
    await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: "short" } })],
    }).compile();
  } catch (error) {
    const frame = error.stack.split("\n").find((l) => l.includes("config.m"));
    say("ConfigError frame", /(config\.m(?:ts|js))/.exec(frame)?.[1]);
  }

  // 2. the metadata that @Injectable() writes
  for (const [name, cls] of [["OrderParser", OrderParser], ["OrdersService", OrdersService]]) {
    say(`${name} __injectable__`, Reflect.getMetadata("__injectable__", cls));
  }
  say("StartupLog __injectable__", Reflect.getMetadata("__injectable__", StartupLog));
  say("StoreCloser __injectable__", Reflect.getMetadata("__injectable__", Closer));

  // 3. the compiled serve-nest on inputs the tests do not use
  const bin = path.join(dist, "bin/serve-nest.mjs");
  const run = (extra) => spawnSync(process.execPath, [bin], {
    env: { PATH: process.env.PATH, API_TOKEN: TOKEN, ...extra },
    encoding: "utf8", timeout: 20_000, killSignal: "SIGKILL",
  });
  const bad = run({ API_TOKEN: "short" });
  say("bad token", `exit ${bad.status}, stderr ${JSON.stringify(bad.stderr.trim())}`);
  const file = path.join(dir, "a-file");
  writeFileSync(file, "x");
  const crash = run({ DATA_DIR: path.join(file, "orders"), PORT: String(await freePort()) });
  const row = JSON.parse(crash.stdout.trim().split("\n")[0] ?? "{}");
  say("crash at start", `exit ${crash.status}, ${row.msg} from ${row.origin}`);
  say("crash stderr empty", crash.stderr === "");
  const taken = net.createServer();
  taken.listen(0, "127.0.0.1");
  await once(taken, "listening");
  const busy = run({ DATA_DIR: path.join(dir, "busy"), PORT: String(taken.address().port) });
  const busyRow = JSON.parse(busy.stdout.trim().split("\n").at(-1) ?? "{}");
  say("port in use", `exit ${busy.status}, ${busyRow.msg} from ${busyRow.origin}`);
  taken.close();
  const port = await freePort();
  const child = spawn(process.execPath, [bin], {
    env: { PATH: process.env.PATH, API_TOKEN: TOKEN, DATA_DIR: path.join(dir, "d"),
      PORT: String(port), READINESS_GRACE_MS: "0" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const closed = once(child, "close");
  let status = "no answer";
  for (let i = 0; i < 300; i++) {
    try {
      status = String((await fetch(`http://127.0.0.1:${port}/health`)).status);
      break;
    } catch {
      await sleep(20);
    }
  }
  child.kill("SIGTERM");
  const [code, signal] = await closed;
  say("clean start", `/health ${status}, exit ${code}, signal ${signal}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
