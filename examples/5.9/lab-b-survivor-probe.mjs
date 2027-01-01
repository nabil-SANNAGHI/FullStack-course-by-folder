// file: examples/5.9/lab-b-survivor-probe.mjs
// The inputs that probe-lab-b-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Run with `node --enable-source-maps`. Each observation is an input that the
// tests of Lab B do not use: an envelope with no `meta`, a message with an extra key, a
// publisher called outside any request, a quote in flight while the service closes, the
// console lines Nest writes, and the name `localhost`. No port, pid or time is printed.
import { createRequire } from "node:module";
import dns from "node:dns/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
const require = createRequire(path.join(scratch, "package.json"));
require("reflect-metadata");
const { ClientProxyFactory, Transport } = require("@nestjs/microservices");
const { Test } = require("@nestjs/testing");
const { firstValueFrom, of } = require("rxjs");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { AppModule } = await load("src/app.module.mjs");
const { open } = await load("src/quote/envelope.mjs");
const { QuoteHandler } = await load("src/quote/quote.handler.mjs");
const { QuoteService } = await load("src/quote/quote.service.mjs");
const { startService } = await load("src/quote/service.mjs");
const { OrderAuditPublisher } = await load("src/audit/order-audit.publisher.mjs");
const { AuditHandler } = await load("src/audit/audit.handler.mjs");
const { AuditLog } = await load("src/audit/audit-log.mjs");
const { TenantContext } = await load("src/tenant/tenant-context.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");
const { getContext, withContext } = await load("../server/src/context/request-context.mjs");

// Everything the program writes to the console is counted and swallowed (Nest's own log
// lines hold a process id and a time): only `say` writes, and a failure says so.
const realOut = process.stdout.write.bind(process.stdout);
let swallowed = 0;
const swallow = (chunk, ...rest) => {
  swallowed += String(chunk).split("\n").filter(Boolean).length;
  const done = rest.at(-1);
  return typeof done === "function" ? done() : true;
};
process.stdout.write = swallow;
process.stderr.write = swallow;
process.on("uncaughtException", (e) => {
  realOut(`probe failed: ${e.message}\n`);
  process.exit(1);
});
const say = (name, value) => realOut(`${name}: ${value}\n`);
const quiet = createLogger({ sink: () => {} });
const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];
const attempt = async (work) => {
  try { return String(await work()); } catch (e) { return `${e.constructor.name}: ${e.message}`; }
};

// 1. `open`: a message with no `meta` stops at the tenant check; a message with a tenant
// and no request id runs under "none"; the work never meets an absent `meta`.
{
  const tenants = new TenantContext();
  const refused = await open(tenants, { payload: 1 }, () => "ran")
    .catch((e) => JSON.stringify(e.getError()));
  say("open, no meta at all", refused);
  say("open, no request id", await open(tenants, { meta: { tenant: "t-acme" }, payload: 1 },
    () => getContext()?.requestId));
}

// 2. The quote handler: a body with an extra key per line is priced the same (the pricer
// reads three named fields), and a failed parse always has an issue to report.
{
  const handler = new QuoteHandler(new QuoteService(quiet), new TenantContext());
  const envelope = (payload) => ({ meta: { tenant: "t-acme", requestId: "r" }, payload });
  const extra = { lines: [{ ...lines[0], note: "extra" }] };
  const plain = await handler.quote(envelope({ lines }));
  const noisy = await handler.quote(envelope(extra));
  say("quote with an extra key", JSON.stringify(noisy) === JSON.stringify(plain) ? "same quote" : "other quote");
  const bad = [{}, { lines: [] }, { lines: [{}] }, { lines: "x" }, null];
  const counts = [];
  for (const payload of bad) {
    const e = await handler.quote(envelope(payload)).catch((err) => err);
    counts.push(e.getError().message === "bad quote" ? "no issue" : "issue");
  }
  say("failed parses with an issue", counts.join(","));
}

// 3. The audit handler: the row's request id with and without one in the message.
{
  const log = new AuditLog();
  const handler = new AuditHandler(log, new TenantContext());
  await handler.created({ meta: { tenant: "t-acme", requestId: "req-7" }, payload: { ref: "A" } });
  await handler.created({ meta: { tenant: "t-acme" }, payload: { ref: "B" } });
  say("audit rows (request ids)", log.rows.map((r) => r.requestId).join(","));
}

// 4. The publisher: inside a request's box it sends one envelope with the tenant and the
// request id (sealed before or after its first await, the same); called outside any
// request it throws before it sends anything, and the error is the thing that may differ.
{
  const sent = [];
  const client = { emit: (pattern, message) => { sent.push([pattern, message]); return of(1); } };
  const tenants = new TenantContext();
  const publisher = new OrderAuditPublisher(client, tenants, quiet);
  await tenants.run(() => {
    tenants.resolve("t-acme");
    return withContext({ requestId: "req-1", tenantId: "t-acme" },
      () => publisher.onStored({ ref: "PO-1" }));
  });
  say("publisher in a request", JSON.stringify(sent[0][1].meta));
  sent.length = 0;
  const outside = await attempt(() => publisher.onStored({ ref: "PO-2" }));
  say("publisher outside a request", String(outside).slice(0, 50));
  say("sent outside a request", sent.length);
}

// 5. The service: the console lines Nest writes while it starts, answers and closes, and
// whether close() returns while a client is still connected.
{
  const before = swallowed;
  const service = await startService(quiet);
  const client = ClientProxyFactory.create({
    transport: Transport.TCP, options: { host: "127.0.0.1", port: service.port },
  });
  await client.connect();
  const message = { meta: { tenant: "t-acme", requestId: "r" }, payload: { lines } };
  const quote = await firstValueFrom(client.send("quote", message));
  await service.close();
  await client.close();
  say("console lines from the service", swallowed > before ? "some" : "none");
  say("quote answered, then close() with the client connected", quote.total.amountMinor);
  say("audit log reachable from the service", service.audit instanceof AuditLog);
}

// 6. The default host of the clients: the name `localhost` and a quote through an API
// that gives no host.
{
  const [first] = await dns.lookup("localhost", { all: true });
  say("localhost resolves to an IPv4 address first", first.family === 4);
  const service = await startService(quiet);
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register({ env: { API_TOKEN: "a-probe-token-of-20-chars" }, logger: quiet,
      adapter: "memory", quotes: { quoteService: { port: service.port }, auditService: { port: service.port } } })],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address();
  const res = await fetch(`http://127.0.0.1:${port}/quotes`, { method: "POST",
    headers: { authorization: "Bearer tok-ana", "content-type": "application/json", connection: "close" },
    body: JSON.stringify({ lines }) });
  say("quote through the default host", res.status);
  await app.close();
  await service.close();
}
