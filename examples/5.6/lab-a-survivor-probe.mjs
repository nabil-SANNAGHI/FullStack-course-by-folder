// file: examples/5.6/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that
// the tests of the tenant layer do not use: the own keys of instances built by hand, a
// tenant guard replaced with overrideProvider, a .env file in the working directory, ids
// that only the prototype chain has, the default deadline read from the configuration,
// and the fields of a log row.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { Readable } from "node:stream";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { Test } = require("@nestjs/testing");
const { Reflector } = require("@nestjs/core");
const { ConfigService } = require("@nestjs/config");
const { ForbiddenException } = require("@nestjs/common");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { CoreModule } = await load("src/core/core.module.mjs");
const { PipelineModule } = await load("src/pipeline/pipeline.module.mjs");
const { AppExceptionFilter } = await load("src/pipeline/app-exception.filter.mjs");
const { TimeoutInterceptor } = await load("src/pipeline/timeout.interceptor.mjs");
const { OrdersService } = await load("src/orders/orders.service.mjs");
const { TenantBox, TenantContext } = await load("src/tenant/tenant-context.mjs");
const { TenantGuard } = await load("src/tenant/tenant.guard.mjs");
const { TenantOrders } = await load("src/tenant/tenant-orders.mjs");
const { TenantSettings } = await load("src/tenant/tenant-settings.mjs");
const { STUB_TOKENS } = await load("src/auth/stub-session.mjs");
const { HANDLER_TIMEOUT_MS } = await load("src/tokens.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");

const say = (name, value) => console.log(`${name}: ${value}`);
const dir = mkdtempSync(path.join(tmpdir(), "survivor-"));
const env = { API_TOKEN: "a-test-token-of-20-chars-or-more", DATA_DIR: dir };
const memoryStore = () => {
  const orders = new Map();
  return { size: 0, logSize: 0, repairedTail: false, get: (ref) => orders.get(ref),
    put: async (next) => void orders.set(next.ref, next), compact: async () => {},
    close: async () => {}, [Symbol.asyncDispose]: async () => {} };
};

async function start(override) {
  const rows = [];
  const logger = createLogger({ sink: (line) => void rows.push(JSON.parse(line)) });
  let builder = Test.createTestingModule({
    imports: [AppModule.register({ env, logger, store: memoryStore(),
      exportLines: () => Readable.from([]) })],
  });
  if (override) builder = builder.overrideProvider(TenantGuard).useValue(override);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${app.getHttpServer().address().port}`;
  return { app, moduleRef, rows, base };
}
const get = (base, url, token) => fetch(`${base}${url}`,
  { headers: token === undefined ? {} : { authorization: token } });

try {
  // 1. the own keys of instances built by hand, and whether each is a plain data property
  {
    const logger = createLogger({ sink: () => {} });
    const context = new TenantContext();
    const settings = new TenantSettings({ tenants: { "t-acme": {} } }, context);
    const orders = new TenantOrders(memoryStore(), () => Readable.from([]), context);
    const plain = (x) => Object.values(Object.getOwnPropertyDescriptors(x))
      .every((d) => d.writable && d.enumerable && d.configurable);
    for (const [name, x] of [
      ["TenantBox", new TenantBox(context)],
      ["TenantSettings", settings],
      ["TenantGuard", new TenantGuard(new Reflector(), context, settings)],
      ["TenantOrders", orders],
      ["OrdersService", new OrdersService(logger, orders)],
      ["TimeoutInterceptor", new TimeoutInterceptor(5, settings)],
      ["AppExceptionFilter", new AppExceptionFilter(logger, context)],
    ]) say(`${name} own keys`, `${Object.keys(x).length} keys, plain ${plain(x)}`);
  }
  // 2. a tenant guard replaced with overrideProvider: the request has a good token
  {
    const { app, base } = await start({
      canActivate: () => { throw new ForbiddenException(); },
    });
    say("overrideProvider(TenantGuard) denying, tok-ana",
      (await get(base, "/orders/PO-1", "Bearer tok-ana")).status);
    await app.close();
  }
  // 3. a .env file in the working directory, a log row, the stub table
  {
    const home = path.join(dir, "cwd");
    mkdirSync(home);
    writeFileSync(path.join(home, ".env"), "FROM_FILE=yes\n");
    const here = process.cwd();
    process.chdir(home);
    try {
      const moduleRef = await Test.createTestingModule({
        imports: [CoreModule.forRoot({ env }), PipelineModule] }).compile();
      say("FROM_FILE through ConfigService",
        moduleRef.get(ConfigService).get("FROM_FILE"));
      say("FROM_FILE in process.env", process.env["FROM_FILE"]);
      await moduleRef.close();
    } finally {
      process.chdir(here);
      delete process.env["FROM_FILE"];
    }
    const { app, base, rows } = await start();
    await get(base, "/orders/PO-1", "Bearer tok-gus");
    const row = rows.find((r) => r.msg === "request rejected");
    say("rejected row of tok-gus", `tenantId ${row?.tenantId} code ${row?.code}`);
    const timeout = app.get(HANDLER_TIMEOUT_MS, { strict: false });
    say("default handler timeout", timeout);
    await app.close();
  }
  say("stub tokens", [...STUB_TOKENS].map(([k, v]) => `${k} ${v.tenantId} ${v.role}`)
    .join("; "));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
