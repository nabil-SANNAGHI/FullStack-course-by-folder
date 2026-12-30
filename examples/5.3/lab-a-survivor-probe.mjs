// file: examples/5.3/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the 14 tests of Lab A do not use.
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
const { Test } = require("@nestjs/testing");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { CONFIG, LOGGER, ORDER_STORE } = await load("src/tokens.mjs");
const { OrderParser } = await load("src/orders/order-parser.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { StoreModule } = await load("src/store/store.module.mjs");
const { configProvider } = await load("src/config/config.provider.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const first = (error) => String(error.message).split("\n")[0];
const dir = mkdtempSync(path.join(tmpdir(), "survivor-"));
process.env.API_TOKEN = "a-test-token-of-20-chars-or-more";
process.env.DATA_DIR = dir;
const config = { DATA_DIR: dir, LOG_LEVEL: "info" };
try {
  // 1. a missing provider's error names the token by its description
  for (const [name, token] of [["CONFIG", CONFIG], ["LOGGER", LOGGER]]) {
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    try {
      ref.get(token, { strict: true });
    } catch (error) {
      say(`strict get ${name}`, first(error).replace(/ \(this.*/, ""));
    }
    await ref.close();
  }

  // 2. the injected members of the instances: own keys, in order, and whether every
  // descriptor is a plain writable, enumerable, configurable data property
  const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const own = (instance) => Object.keys(instance).join(",");
  const plain = (instance) => Object.values(Object.getOwnPropertyDescriptors(instance))
    .every((d) => d.writable && d.enumerable && d.configurable);
  say("OrdersService keys", `${own(app.get(OrdersService))} plain ${plain(app.get(OrdersService))}`);
  say("StoreModule keys", `${own(app.get(StoreModule))} plain ${plain(app.get(StoreModule))}`);

  // 3. the graph answers the same lookups, and close() closes the store
  const store = app.get(ORDER_STORE);
  say("tokens found", [typeof app.get(CONFIG), typeof store, typeof app.get(OrdersService)]
    .join(" "));
  await app.close();
  const later = await store.put({ ref: "x", tenantId: "t", currency: "EUR", lines: [] })
    .then(() => "put accepted", (error) => `put refused: ${error.message}`);
  say("after close", later);

  // 4. the default sink: a row on the standard output when an order is placed
  const written = [];
  const write = process.stdout.write.bind(process.stdout);
  const real = await Test.createTestingModule({ imports: [AppModule] }).compile();
  process.stdout.write = (text, ...rest) => (written.push(String(text)), true);
  try {
    await real.get(OrdersService).place({
      ref: "PO-1", tenantId: "t1", currency: "EUR",
      lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
    });
  } finally {
    process.stdout.write = write;
  }
  say("rows on stdout", written.filter((t) => t.includes('"order placed"')).length);
  await real.close();

  // 5. close() waits for a store whose close takes a moment
  let closed = false;
  const slow = {
    get: () => undefined,
    put: async () => {},
    close: () => new Promise((resolve) => setTimeout(() => ((closed = true), resolve()), 30)),
  };
  const waited = await Test.createTestingModule({ imports: [StoreModule] })
    .overrideProvider(CONFIG).useValue(config)
    .overrideProvider(ORDER_STORE).useValue(slow)
    .compile();
  await waited.close();
  say("closed when close() returned", closed);

  // 6. the metadata that @Injectable() writes
  for (const [name, cls] of [["OrderParser", OrderParser], ["OrdersService", OrdersService]]) {
    say(`${name} __injectable__`, Reflect.getMetadata("__injectable__", cls));
  }

  // 7. the first stack frame of a ConfigError: the file it names
  process.env.API_TOKEN = "short";
  try {
    await Test.createTestingModule({ providers: [configProvider()] }).compile();
  } catch (error) {
    const frame = error.stack.split("\n").find((l) => l.includes("config.m"));
    say("ConfigError frame", /(config\.m(?:ts|js))/.exec(frame)?.[1]);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
