// file: examples/5.9/alive.mts
// Is the other service alive? (Section 5.9.7) The status stream of a client, a
// readiness check built from the `ping` pattern and a deadline, and two closes of the
// service with a request in flight. Gates (Section 5.8.2), no clock; port 0, nothing
// printed of a port. The restart reuses the port the first start reported.
import "reflect-metadata";
import * as net from "node:net";
import { Controller, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ClientProxyFactory, MessagePattern, Transport } from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions } from "@nestjs/microservices";
import { filter, firstValueFrom, timeout } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(36)} ${text}`);
};
const gate = () => {
  let open!: () => void;
  const wait = new Promise<void>((resolve) => { open = resolve; });
  return { wait, open };
};
let pingGate = gate();
pingGate.open(); // the ping answers at once until a run re-arms the gate
let entered = gate(); // the held handler has started
let hold = gate(); // the held handler may finish

@Controller()
class Handlers {
  @MessagePattern("ping")
  async ping(): Promise<string> { await pingGate.wait; return "pong"; }

  @MessagePattern("hold")
  async held(): Promise<string> {
    entered.open();
    await hold.wait;
    return "finished";
  }
}
@Module({ controllers: [Handlers] })
class ServiceModule {}

const start = async (port: number, graceful = false) => {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
    transport: Transport.TCP,
    options: { host: "127.0.0.1", port, ...(graceful ? { gracefulShutdown: true } : {}) },
    logger: false, abortOnError: false,
  });
  await app.listen();
  return { app, port: (app.unwrap<net.Server>().address() as net.AddressInfo).port };
};
const connect = (port: number): ClientProxy => ClientProxyFactory.create({
  transport: Transport.TCP, options: { host: "127.0.0.1", port },
});

// the readiness check a /readyz route would call: one ping, one deadline
type Verdict = "up" | "down: timeout" | "down: refused" | "down: other";
async function checkQuotes(client: ClientProxy, deadlineMs: number): Promise<Verdict> {
  try {
    await firstValueFrom(client.send("ping", {}).pipe(timeout(deadlineMs)));
    return "up";
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") return "down: timeout";
    if (e instanceof Error && e.message.includes("ECONNREFUSED")) return "down: refused";
    return "down: other";
  }
}

const first = await start(0);
const client = connect(first.port);
const seen: string[] = [];
client.status.subscribe((s) => seen.push(s));
try {
  show("status before connect()", seen);
  await client.connect();
  show("status after connect()", seen);
  show("check, service up", await checkQuotes(client, 1000));
  pingGate = gate(); // a service that is up but stuck
  show("check, ping held (deadline 20)", await checkQuotes(client, 20));
  show("status, ping held", seen);
  pingGate.open();
  const gone = firstValueFrom(client.status.pipe(filter((s) => s === "disconnected")));
  await first.app.close();
  await gone;
  show("status after the service closed", seen);
  show("check, service closed", await checkQuotes(client, 1000));
  show("status after that check", seen);
  const second = await start(first.port);
  show("check, service restarted", await checkQuotes(client, 1000));
  show("status after the restart", seen);
  await second.app.close();
} finally {
  client.close();
}

// close() with a request in flight: the default, then `gracefulShutdown: true`
for (const graceful of [false, true]) {
  entered = gate();
  hold = gate();
  const service = await start(0, graceful);
  const caller = connect(service.port);
  try {
    await caller.connect();
    const reply = firstValueFrom(caller.send("hold", {})).then(
      (value) => ({ reply: value }), (e: Error) => ({ failed: e.message }),
    );
    await entered.wait;
    const closing = service.app.close();
    if (graceful) hold.open(); // the handler finishes while close() waits for it
    await closing;
    if (!graceful) hold.open(); // too late: the connection is gone
    show(`in flight, gracefulShutdown ${graceful}`, await reply);
  } finally {
    caller.close();
  }
}
