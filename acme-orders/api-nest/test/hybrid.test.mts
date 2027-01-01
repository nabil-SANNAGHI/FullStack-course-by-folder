// file: acme-orders/api-nest/test/hybrid.test.mts
// One process, two doors (Section 5.9.8): the order API over HTTP and the quote service
// over TCP, from one module graph. What the HTTP pipeline does to a message is the point
// of this file. Both ports are 0 and read back; no test waits for a clock.
import "reflect-metadata";
import assert from "node:assert/strict";
import type { AddressInfo, Server } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Controller, Get, Module } from "@nestjs/common";
import { ClientProxyFactory, Transport } from "@nestjs/microservices";
import type { ClientProxy } from "@nestjs/microservices";
import { Test } from "@nestjs/testing";
import { firstValueFrom } from "rxjs";
import { AppModule } from "../src/app.module.mts";
import { AuditLog } from "../src/audit/audit-log.mts";
import { ServiceModule } from "../src/quote/quote.modules.mts";
import { QuoteService } from "../src/quote/quote.service.mts";
import { TOKEN, order, rowsLogger } from "./helpers.mts";
import { gate, opens } from "./jobs-helpers.mts";
import { acme } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];
const message = { meta: { tenant: "t-acme", requestId: "r-1" }, payload: { lines } };

// The HTTP door of this process reads what the TCP door recorded: it needs the module
// that hosts the consumers to export the log.
@Controller("audit")
class AuditView {
  readonly log: AuditLog;
  constructor(log: AuditLog) {
    this.log = log;
  }
  @Get()
  rows(): ReadonlyArray<object> {
    return this.log.rows;
  }
}
@Module({ imports: [ServiceModule], controllers: [AuditView] })
class AuditViewModule {}

// The API and the service handlers in one module graph; the TCP door is connected to the
// same application. `inheritAppConfig` is the option under test.
async function startHybrid(
  t: TestContext,
  inheritAppConfig: boolean,
  pricing?: Pick<QuoteService, "price">, // a stand-in for a test that holds the quote
) {
  const { logger, rows } = rowsLogger();
  const builder = Test.createTestingModule({
    imports: [
      AppModule.register({ env: { API_TOKEN: TOKEN }, logger, adapter: "memory" }),
      AuditViewModule,
    ],
  });
  const moduleRef = await (pricing === undefined ? builder
    : builder.overrideProvider(QuoteService).useValue(pricing)).compile();
  const app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
  const micro = app.connectMicroservice(
    { transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 } },
    { inheritAppConfig },
  );
  await app.startAllMicroservices();
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close(), { timeout: 10_000 }); // a second close does nothing
  const tcp = (micro.unwrap<Server>().address() as AddressInfo).port;
  const http = (app.getHttpServer().address() as AddressInfo).port;
  const client: ClientProxy = ClientProxyFactory.create({
    transport: Transport.TCP, options: { host: "127.0.0.1", port: tcp },
  });
  t.after(() => client.close(), { timeout: 10_000 });
  return { base: `http://127.0.0.1:${http}`, client, rows, app };
}

const ask = (client: ClientProxy) =>
  firstValueFrom(client.send<{ applied: string[] }>("quote", message));
const post = (base: string, body: unknown, headers: object = acme) =>
  fetch(`${base}/orders`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const priced = (rows: ReadonlyArray<Record<string, unknown>>) =>
  rows.filter((r) => String(r["msg"]).startsWith("priced"));
const failed = (rows: ReadonlyArray<Record<string, unknown>>) =>
  rows.filter((r) => r["msg"] === "request failed");

test("one process: the API over HTTP, the quote service over TCP", limit, async (t) => {
  const { base, client } = await startHybrid(t, false);
  assert.equal((await post(base, order("PO-1"))).status, 201);
  assert.deepEqual((await ask(client)).applied, ["SAVE5"]);
});

test("by default the HTTP pipeline does not apply to a message", limit, async (t) => {
  const { base, client, rows } = await startHybrid(t, false);
  assert.equal((await post(base, order("PO-1"), {})).status, 401); // HTTP is guarded
  assert.deepEqual((await ask(client)).applied, ["SAVE5"]); // the TCP door is not
  assert.deepEqual(failed(rows), []);
  assert.equal(priced(rows).length, 1);
});

test("inheritAppConfig: the HTTP guard runs on a message and fails", limit, async (t) => {
  const { client, rows } = await startHybrid(t, true);
  await assert.rejects(ask(client), (e: unknown) =>
    (e as { message?: string }).message === "Internal server error");
  assert.deepEqual(failed(rows).map((r) => r["code"]), ["INTERNAL"]);
  assert.deepEqual(priced(rows), []);
});

test("closing the app closes both doors", limit, async (t) => {
  const { base, client, app } = await startHybrid(t, false);
  assert.deepEqual((await ask(client)).applied, ["SAVE5"]);
  await app.close();
  await assert.rejects(ask(client), /ECONNREFUSED|Connection closed/);
  await assert.rejects(post(base, order("PO-2")), /fetch failed/);
});

test("a message held in the service does not hold the HTTP door", limit, async (t) => {
  const held = gate();
  const entered = gate();
  opens(t, held); // before the app starts: a failed assertion must not hang close()
  const pricing = {
    price: async () => {
      entered.open();
      await held.opened;
      return { applied: ["SAVE5"] };
    },
  } as unknown as Pick<QuoteService, "price">;
  const { base, client } = await startHybrid(t, false, pricing);
  const slow = ask(client);
  await entered.opened; // the handler holds the message now
  assert.equal((await post(base, order("PO-3"))).status, 201);
  held.open();
  assert.deepEqual((await slow).applied, ["SAVE5"]);
});

test("the HTTP door reads the rows the TCP door recorded", limit, async (t) => {
  const { base, client, app } = await startHybrid(t, false);
  const log = app.get(AuditLog, { strict: false });
  await firstValueFrom(client.emit("order.created", {
    meta: { tenant: "t-acme", requestId: "r-9" }, payload: { ref: "PO-7" },
  }));
  await log.until(1);
  const res = await fetch(`${base}/audit`, {
    headers: acme, signal: AbortSignal.timeout(20_000),
  });
  assert.deepEqual(await res.json(),
    [{ tenant: "t-acme", requestId: "r-9", ref: "PO-7" }]);
});
