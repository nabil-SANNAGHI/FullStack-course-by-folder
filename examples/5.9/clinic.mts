// file: examples/5.9/clinic.mts
// The debugging clinic (Section 5.9.13), six cases, each run broken beside its fix. One
// service and one client on port 0 (nothing prints a port); case f starts its own
// listeners. No sleeps: the handler that "hangs" is held by a gate (Section 5.8.2), and
// the only timer is the client's deadline (Section 5.9.4).
import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import * as net from "node:net";
import { Controller, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, EventPattern, MessagePattern, Payload, RpcException, Transport,
} from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom, retry, timeout } from "rxjs";

const row = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(34)}${text}`);
};

let release!: () => void;
const hold = new Promise<void>((resolve) => { release = resolve; });
let openAudit!: () => void;
const auditGate = new Promise<void>((resolve) => { openAudit = resolve; });
let done!: () => void;
const finished = new Promise<void>((resolve) => { done = resolve; });
const log: string[] = [];
const box = new AsyncLocalStorage<{ tenant: string }>();
let charges = 0;
let attempts = 0;
const seen = new Set<string>();
interface Envelope<T> { readonly meta: { readonly tenant?: string }; readonly payload: T }

@Controller()
class Handlers {
  @MessagePattern("slow")
  async slow(): Promise<string> { await hold; return "late reply"; }

  @EventPattern("audit")
  async audit(): Promise<void> { await auditGate; log.push("audit written"); done(); }

  @MessagePattern("barrier")
  barrier(): string { return "barrier"; }

  @MessagePattern("who")
  who(): { tenant: string } {
    const ids = box.getStore();
    if (ids === undefined) throw new RpcException({ code: "NO_TENANT" });
    return ids;
  }

  @MessagePattern("who.sealed")
  whoSealed(@Payload() env: Envelope<object>): { tenant: string } {
    const tenant = env.meta.tenant;
    if (tenant === undefined) throw new RpcException({ code: "NO_TENANT" });
    return box.run({ tenant }, () => this.who());
  }

  @MessagePattern("charge")
  charge(): { charges: number } {
    charges += 1; // the side effect comes before the failure
    attempts += 1;
    if (attempts % 3 !== 0) throw new RpcException("try again");
    return { charges };
  }

  @MessagePattern("charge.once")
  chargeOnce(@Payload() data: { key: string }): { charges: number } {
    if (!seen.has(data.key)) { seen.add(data.key); charges += 1; }
    attempts += 1;
    if (attempts % 3 !== 0) throw new RpcException("try again");
    return { charges };
  }
}
@Module({ controllers: [Handlers] })
class ServiceModule {}

const service = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
  transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 },
  logger: false, abortOnError: false,
});
await service.listen();
const port = (service.unwrap<net.Server>().address() as net.AddressInfo).port;
const client = ClientProxyFactory.create({
  transport: Transport.TCP, options: { host: "127.0.0.1", port },
});
await client.connect();
const ask = <T,>(pattern: string, data: unknown = {}): Promise<T> =>
  firstValueFrom(client.send<T>(pattern, data));
const fail = (call: Promise<unknown>): Promise<unknown> => call.catch((e: unknown) => e);

try {
  // a. A call with no deadline, against one with a deadline.
  const forever = ask<string>("slow");
  // a request that needs a round trip answers while `forever` is still unanswered
  const first = await Promise.race([
    forever, ask<string>("barrier").then(() => "still pending"),
  ]);
  row("a. no deadline", first);
  const limited = await fail(firstValueFrom(client.send("slow", {}).pipe(timeout(5))));
  row("a. with a deadline", (limited as Error).name);
  release();
  await forever;

  // b. A pattern typo, read from the error the caller gets.
  // the full message is 69 characters; the row keeps the phrase that names the cause
  const typo = String(await fail(ask("qoute")));
  row("b. pattern \"qoute\"", /no matching message handler/.exec(typo)?.[0] ?? typo);

  // c. emit read as handled: the log right after it, against the log after the gate.
  await firstValueFrom(client.emit("audit", {}));
  row("c. log right after emit", log);
  openAudit();
  await finished;
  row("c. log after the handler ended", log);

  // d. A handler that reads a tenant the wire did not carry, against the envelope.
  const sent = box.run({ tenant: "acme" }, () => fail(ask("who")));
  row("d. caller in a box, plain send", await sent);
  row("d. tenant in the envelope", await ask("who.sealed", { meta: { tenant: "acme" } }));

  // e. A retried charge, against the same retry with a key.
  const retried = firstValueFrom(client.send("charge", {}).pipe(retry(2)));
  row("e. retry(2), no key", `${JSON.stringify(await retried)} for 1 order`);
  charges = 0;
  attempts = 0;
  const keyed = firstValueFrom(client.send("charge.once", { key: "o-1" }).pipe(retry(2)));
  row("e. retry(2), one key", `${JSON.stringify(await keyed)} for 1 order`);
} finally {
  release();
  openAudit();
  client.close();
  await service.close();
}

// f. A fixed port held by the first listener, against port 0 for both.
const listen = (server: net.Server, at: number): Promise<string> =>
  new Promise((resolve) => {
    server.once("error", (e: NodeJS.ErrnoException) => resolve(String(e.code)));
    server.listen(at, "127.0.0.1", () => resolve("listening"));
  });
for (const fixed of [true, false]) {
  const one = net.createServer();
  const two = net.createServer();
  try {
    const at = await listen(one, 0);
    const held = (one.address() as net.AddressInfo).port;
    const second = await listen(two, fixed ? held : 0);
    const label = `f. second listener, ${fixed ? "fixed port" : "port 0"}`;
    row(label, `${at}, then ${second}`);
  } finally {
    one.close();
    two.close();
  }
}
