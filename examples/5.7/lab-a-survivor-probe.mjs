// file: examples/5.7/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of the data layer do not use: the numbers of the positions, pages at every
// limit on two adapters, a cursor walked to its end and cursors forged four ways, the
// errors Nest logs while it destroys the module of a handle that was closed early, and
// the own keys of a service built by hand.
import { createRequire } from "node:module";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { createMemoryAdapter } = await load("src/data/memory-adapter.mjs");
const { createSqliteAdapter } = await load("src/data/sqlite-adapter.mjs");
const { DataModule, SQLITE_DB } = await load("src/data/data.module.mjs");
const { CoreModule } = await load("src/core/core.module.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { decodeCursor } = await load("../server/src/codec/cursor.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const tenant = () => "t-a";
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }] });
const adapters = {
  memory: () => createMemoryAdapter({ tenant }),
  sqlite: () => createSqliteAdapter({ db: new DatabaseSync(":memory:"), tenant }),
};
const logger = createLogger({ sink: () => {} });

for (const [name, make] of Object.entries(adapters)) {
  const repository = make();
  for (const ref of ["A", "B", "C"]) await repository.put(order(ref));
  const all = await repository.list(0, 10);
  say(`${name} positions`, all.items.map((e) => e.position).join(","));
  for (const limit of [1, 2, 3, 4]) {
    const page = await repository.list(0, limit);
    say(`${name} list(0, ${limit})`,
      `${page.items.map((e) => e.order.ref).join(",")} more ${page.more}`);
  }
  // the service over this adapter: a cursor walked to the end, then forged cursors
  const service = new OrdersService(logger, repository);
  const walked = [];
  let next;
  do {
    const page = await service.list({ limit: 1, ...(next ? { cursor: decodeCursor(next) } : {}) });
    walked.push(page.items.map((o) => o.ref).join("") + (page.next ? ">" : "."));
    next = page.next;
  } while (next !== undefined);
  say(`${name} cursor walk, limit 1`, walked.join(" "));
  const real = decodeCursor((await service.list({ limit: 1 })).next);
  for (const [label, cursor] of [["valid", real], ["wrong id", { ...real, id: "B" }],
    ["position 0", { ...real, createdAtMs: 0 }], ["position 99", { ...real, createdAtMs: 99 }]]) {
    const result = await service.list({ limit: 1, cursor }).then(
      (page) => page.items.map((o) => o.ref).join(","), (error) => error.code);
    say(`${name} cursor ${label}`, result);
  }
  say(`${name} OrdersService own keys`, Object.keys(service).join(","));
}

// A handle closed before the application is: Nest logs a hook that throws, and
// close() still resolves, so only what reaches the standard error tells the two apart.
{
  const written = [];
  const write = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk) => (written.push(String(chunk)), true);
  try {
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: "a-test-token-of-20-chars-or-more" } }),
        DataModule.register({ adapter: "sqlite" })],
    }).compile();
    moduleRef.get(SQLITE_DB).close();
    await moduleRef.close();
  } finally {
    process.stderr.write = write;
  }
  const logged = written.some((text) => text.includes("database is not open"));
  say("close() resolved; the destroy hook's error reached stderr", logged);
}
