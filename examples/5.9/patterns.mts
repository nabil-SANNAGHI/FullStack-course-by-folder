// file: examples/5.9/patterns.mts
// Message patterns and event patterns (Section 5.9.3). One service, ports 0, nothing
// printed of a port. A gate (Section 5.8.2) holds `slow.event` so the order of events
// is read from the program, not from a clock; `barrier` is a request sent after an
// event on the same connection (it waits for a handler that does not await, not for one
// that does). `send` is cold and `emit` eager: neither is subscribed to below.
import "reflect-metadata";
import * as net from "node:net";
import { Controller, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, EventPattern, MessagePattern, Payload, Transport,
} from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(36)} ${text}`);
};

const log: string[] = [];
let release!: () => void;
const hold = new Promise<void>((resolve) => { release = resolve; });
let finished!: () => void;
const slowDone = new Promise<void>((resolve) => { finished = resolve; });

@Controller()
class AuditHandler {
  @EventPattern("slow.event")
  async slow(): Promise<void> {
    await hold;
    log.push("slow event done");
    finished();
  }

  @EventPattern("order.created")
  first(@Payload() data: { ref: string }): string {
    log.push(`handler A ${data.ref}`);
    return "not a reply";
  }

  @EventPattern("order.created")
  second(@Payload() data: { ref: string }): void {
    log.push(`handler B ${data.ref}`);
  }

  @EventPattern("boom")
  boom(): void {
    log.push("boom handler ran");
    throw new Error("listener failed");
  }

  @MessagePattern("same")
  sameMessage(): string {
    return "reply of the message handler";
  }

  @EventPattern("same")
  sameEvent(): void {
    log.push("event handler of same");
  }

  @EventPattern("eager.event")
  eager(): void {
    log.push("eager event ran");
  }

  @MessagePattern("cold.message")
  cold(): string {
    log.push("cold message ran");
    return "cold";
  }

  @MessagePattern("barrier")
  barrier(): string {
    return "barrier";
  }
}

@Module({ controllers: [AuditHandler] })
class ServiceModule {}

const app = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port: 0 },
  logger: false,
  abortOnError: false,
});
await app.listen();
const port = (app.unwrap<net.Server>().address() as net.AddressInfo).port;
const client = ClientProxyFactory.create({
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port },
});
await client.connect();
const barrier = (): Promise<string> => firstValueFrom(client.send("barrier", {}));
try {
  // broken: read the effect right after emit
  const result = await firstValueFrom(client.emit("slow.event", { ref: "o-1" }));
  show("emit resolved with", result === undefined ? "undefined" : result);
  show("log right after emit", log);
  await barrier();
  show("log when the barrier answered", log);
  release();
  await slowDone;
  show("log after the gate opened", log);

  await firstValueFrom(client.emit("order.created", { ref: "o-2" }));
  await barrier();
  show("one event, two handlers", log.slice(1));

  const boom = await firstValueFrom(client.emit("boom", {}));
  await barrier();
  show("emit boom resolved with", boom === undefined ? "undefined" : boom);
  show("the handler ran", log.at(-1) ?? "");

  const none = await firstValueFrom(client.emit("nobody.listens", {}));
  show("emit to no handler resolved with", none === undefined ? "undefined" : none);

  const reply = await firstValueFrom(client.send("order.created", { ref: "o-3" }));
  show("send to an event pattern replied", reply as object);
  show("log after that send", log.slice(-2));

  show("same string, send gets", await firstValueFrom(client.send("same", {})));
  await firstValueFrom(client.emit("same", {}));
  await barrier();
  show("same string, emit ran the event", log.includes("event handler of same"));

  // nobody subscribes to either result
  client.emit("eager.event", {});
  client.send("cold.message", {});
  await barrier();
  show("emit, never subscribed, ran", log.includes("eager event ran"));
  show("send, never subscribed, ran", log.includes("cold message ran"));
} finally {
  client.close();
  await app.close();
}
