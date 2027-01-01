// file: examples/5.9/quiz.mts
// The 5.9.15 quiz: one program, one line of output for each of the nine items. One TCP
// service and one client on port 0 (nothing prints a port); a gate, not a clock, holds
// the slow event. Usage (repository root; decorators need tsc, Section 5.3.3):
//   node scripts/run-nest-example.mjs examples/5.9/quiz.mts
import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import * as net from "node:net";
import {
  Controller, Injectable, Module, UseGuards,
} from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, EventPattern, MessagePattern, RpcException, Transport,
} from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom, retry } from "rxjs";

const lines: string[] = [];
const say = (n: number, text: string): void => {
  lines[n] = `${n} ${text}`;
};
const als = new AsyncLocalStorage<string>();
const log: string[] = [];
let charged = 0;
let guardType = "?";
let release: () => void = () => undefined;
const held = new Promise<void>((resolve) => { release = resolve; });
let finished: () => void = () => undefined;
const done = new Promise<void>((resolve) => { finished = resolve; });

@Injectable()
class Spy implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    guardType = context.getType();
    return true;
  }
}

@Controller()
class Handlers {
  @EventPattern("slow")
  async slow(): Promise<void> {
    await held;
    log.push("handled");
    finished();
  }

  @MessagePattern("date")
  date(): { at: Date } { return { at: new Date(0) }; }

  @MessagePattern("plain")
  plain(): never { throw new Error("database password is hunter2"); }

  @MessagePattern("coded")
  coded(): never { throw new RpcException({ code: "INVALID_INPUT", message: "no" }); }

  @MessagePattern("tenant")
  tenant(): { sees: string } { return { sees: als.getStore() ?? "nothing" }; }

  @MessagePattern("guarded")
  @UseGuards(Spy)
  guarded(): string { return "ok"; }

  @MessagePattern("charge")
  charge(): { charged: number } {
    charged += 1;
    if (charged < 3) throw new RpcException("try again");
    return { charged };
  }
}
@Module({ controllers: [Handlers] })
class ServiceModule {}

const start = async (port: number) => {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
    transport: Transport.TCP, options: { host: "127.0.0.1", port },
    logger: false, abortOnError: false,
  });
  await app.listen();
  return { app, port: (app.unwrap<net.Server>().address() as net.AddressInfo).port };
};
const fails = (client: ClientProxy, pattern: string): Promise<unknown> =>
  firstValueFrom(client.send(pattern, {})).then(() => "ok", (e: unknown) => e);

const service = await start(0);
const client = ClientProxyFactory.create({
  transport: Transport.TCP, options: { host: "127.0.0.1", port: service.port },
});
try {
  await client.connect();
  await firstValueFrom(client.emit("slow", {}));
  say(1, JSON.stringify(log));
  release();
  await done;
  const { at } = await firstValueFrom(client.send<{ at: Date }>("date", {}));
  say(2, typeof at);
  say(3, (await fails(client, "plain") as { message: string }).message);
  say(4, (await fails(client, "coded") as { code: string }).code);
  say(5, (await als.run("acme", () => firstValueFrom(client.send<{ sees: string }>(
    "tenant", {})))).sees);
  await firstValueFrom(client.send("guarded", {}));
  say(6, guardType);
  const reply = await firstValueFrom(client.send<{ charged: number }>("charge", {})
    .pipe(retry({ count: 2 })));
  say(8, `${reply.charged} tries, ${charged} side effects`);
  say(7, await new Promise<string>((resolve) => {
    const second = net.createServer();
    second.once("error", (e: NodeJS.ErrnoException) => resolve(e.code ?? "?"));
    second.listen(service.port, "127.0.0.1");
  }));
} finally {
  client.close();
  await service.app.close();
}
say(9, await new Promise<string>((resolve) => {
  const socket = net.connect(service.port, "127.0.0.1");
  socket.once("error", (e: NodeJS.ErrnoException) => resolve(e.code ?? "?"));
}));
console.log(lines.filter(Boolean).join("\n"));
