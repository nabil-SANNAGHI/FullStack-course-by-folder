// file: examples/5.9/redis-transport.mts
// Redis as a transport (Section 5.9.9). The same handlers as over TCP, a different
// promise: an event with no subscriber is lost, two subscribed services both handle one
// request, and a request with no service ends only by the caller's deadline. Needs a
// Redis server on REDIS_PORT (examples/5.9/probe-redis.sh starts a throwaway one).
// Nothing prints a port or an id; handlers and the spy open gates, nothing sleeps.
import "reflect-metadata";
import { Controller, Logger, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, EventPattern, MessagePattern, Payload, Transport,
} from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import { Redis } from "ioredis";
import { firstValueFrom, timeout } from "rxjs";

Logger.overrideLogger(false); // the transport clients log a pid and a time
const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(44)} ${text}`);
};
const showEach = (label: string, lines: string[]): void => {
  console.log(label);
  for (const line of lines) console.log(`  ${line}`);
};
const port = Number(process.env["REDIS_PORT"]);
if (!Number.isInteger(port)) throw new Error("REDIS_PORT is not set");
const options = { host: "127.0.0.1", port };
const handled: string[] = [];
const waiters: Array<() => void> = [];
const nextHandled = (): Promise<void> =>
  new Promise<void>((resolve) => { waiters.push(resolve); });

const makeModule = (who: string) => {
  @Controller()
  class Handlers {
    @MessagePattern("quote")
    quote(@Payload() data: { n: number }): { total: number; by: string } {
      handled.push(`${who} quote`);
      waiters.shift()?.();
      return { total: data.n * 2, by: who };
    }

    @EventPattern("order.created")
    created(@Payload() data: { ref: string }): void {
      handled.push(`${who} event ${data.ref}`);
      waiters.shift()?.();
    }
  }
  @Module({ controllers: [Handlers] })
  class ServiceModule {}
  return ServiceModule;
};
const startService = async (who: string) => {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    makeModule(who),
    { transport: Transport.REDIS, options, logger: false, abortOnError: false },
  );
  await app.listen();
  return app;
};

// a spy: an ordinary Redis subscriber that sees every channel and payload
const spy = new Redis({ ...options, maxRetriesPerRequest: null });
const seen: string[] = [];
const spyWaiters: Array<{ count: number; open: () => void }> = [];
spy.on("pmessage", (_pattern: string, channel: string, message: string) => {
  seen.push(`${channel} ${message}`.replace(/"id":"[^"]+"/, '"id":"<id>"'));
  for (const w of spyWaiters) if (seen.length >= w.count) w.open();
});
const spied = (count: number): Promise<void> =>
  new Promise<void>((open) => {
    if (seen.length >= count) open(); // already there: nothing to wait for
    else spyWaiters.push({ count, open });
  });
await spy.psubscribe("*");

const client = ClientProxyFactory.create({ transport: Transport.REDIS, options });
await client.connect();
try {
  // 1. an event published with nobody subscribed is gone
  await firstValueFrom(client.emit("order.created", { ref: "early" }));
  const a = await startService("A");
  const handledOnce = nextHandled();
  await firstValueFrom(client.emit("order.created", { ref: "late" }));
  await Promise.all([handledOnce, spied(2)]);
  show("events handled (the first was early)", handled);
  showEach("what a spy saw (emit):", seen);

  // 2. a request with one service, and the reply channel
  seen.length = 0;
  spyWaiters.length = 0;
  const reply = await firstValueFrom(client.send("quote", { n: 4 }));
  await spied(2);
  show("send quote to one service", reply);
  showEach("what a spy saw (send):", seen);

  // 3. step 6: a second service subscribed to the same pattern
  const b = await startService("B");
  handled.length = 0;
  const both = Promise.all([nextHandled(), nextHandled()]);
  const first = await firstValueFrom(
    client.send<{ total: number; by: string }>("quote", { n: 4 }),
  );
  await both;
  // which service answered first is not fixed, so the row names the pair, not the winner
  const winner = first.by === "A" || first.by === "B" ? "A or B" : first.by;
  show("two services: the caller gets", { total: first.total, by: winner });
  show("two services: handled by", [...handled].sort());
  await a.close();
  await b.close();

  // 4. step 7: no service at all, the deadline is the caller's own
  try {
    await firstValueFrom(client.send("quote", { n: 1 }).pipe(timeout(30)));
    show("send with no service", "replied");
  } catch (error) {
    show("send with no service, timeout(30)", (error as Error).name);
  }
} finally {
  client.close();
  spy.disconnect();
}
