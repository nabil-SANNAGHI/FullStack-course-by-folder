// file: examples/5.9/envelope.mts
// Context across a process (Section 5.9.6). The box of examples/5.8/tenant-cut.mts, cut
// again with a request id, then `seal` and `open`. The service runs twice: in this
// process, and in a child this file forks (run with the argument "child"). Port 0,
// nothing printed of a port or a pid; the child is stopped by the pid `fork` returned.
import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import { fork } from "node:child_process";
import * as net from "node:net";
import { Controller, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, Ctx, MessagePattern, Payload, RpcException, Transport,
} from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions, TcpContext } from "@nestjs/microservices";
import { Observable, firstValueFrom } from "rxjs";

interface Ids { readonly tenant: string; readonly requestId: string }
interface Envelope<T> { readonly meta: Partial<Ids>; readonly payload: T }
const box = new AsyncLocalStorage<Ids>();
const current = (): Ids => {
  const ids = box.getStore();
  if (ids === undefined) throw new Error("no tenant in this context: fail closed");
  return ids;
};

// seal: the sender reads its own box; no tenant, nothing leaves.
const seal = <T,>(payload: T): Envelope<T> => ({ meta: { ...current() }, payload });

// open: the receiver refuses a message with no tenant, then opens a box of its own.
const open = <T, R>(env: Envelope<T>, work: (payload: T) => R): R => {
  const { tenant, requestId } = env.meta ?? {};
  if (typeof tenant !== "string" || tenant === "") {
    throw new RpcException({ code: "NO_TENANT", message: "the message has no tenant" });
  }
  return box.run({ tenant, requestId: requestId ?? "none" }, () => work(env.payload));
};

let counter = 0; // the memory of THIS process
@Controller()
class Handlers {
  @MessagePattern("whoami")
  whoami(@Payload() data: { parentPid: number }) {
    counter += 1;
    return {
      sees: box.getStore()?.tenant ?? "nothing",
      sameProcess: process.pid === data.parentPid,
      counter,
    };
  }

  @MessagePattern("work")
  work(@Payload() env: Envelope<{ n: number }>) {
    return open(env, (p) => ({ ...current(), n: p.n }));
  }

  @MessagePattern("meta")
  meta(@Ctx() ctx: TcpContext) {
    return { packet: ctx.getMetadata() ?? null, sees: box.getStore()?.tenant ?? null };
  }
}
@Module({ controllers: [Handlers] })
class ServiceModule {}

async function serve() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
    transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 },
    logger: false, abortOnError: false,
  });
  // the server half of the metadata form: re-enter the box before any handler
  app.registerPreRequestHook((context, next) => {
    const md = context.switchToRpc().getContext<TcpContext>().getMetadata();
    if (md?.["tenant"] === undefined) return next();
    const ids = { tenant: md["tenant"], requestId: md["requestId"] ?? "none" };
    return new Observable((out) => box.run(ids, () => next().subscribe(out)));
  });
  await app.listen();
  return { app, port: (app.unwrap<net.Server>().address() as net.AddressInfo).port };
}

if (process.argv[2] === "child") {
  const { port } = await serve();
  process.send?.({ port });
} else {
  const show = (label: string, value: unknown): void =>
    console.log(`${label.padEnd(24)} ${JSON.stringify(value)}`);
  const dial = (port: number): ClientProxy => ClientProxyFactory.create({
    transport: Transport.TCP, options: { host: "127.0.0.1", port },
  });
  const ask = (c: ClientProxy, pattern: string, data: unknown) =>
    firstValueFrom(c.send(pattern, data));
  const refused = async (c: ClientProxy, data: unknown) => {
    try { return await ask(c, "work", data); } catch (e) { return e; }
  };

  const local = await serve();
  const child = fork(process.argv[1] ?? "", ["child"], {
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  const childPort = await new Promise<number>((resolve) =>
    child.once("message", (m) => resolve((m as { port: number }).port)));
  const here = dial(local.port);
  const there = dial(childPort);
  try {
    await Promise.all([here.connect(), there.connect()]);
    counter = 100; // the parent's own memory
    const ids = { tenant: "acme", requestId: "r-1" };
    const hello = { parentPid: process.pid };
    const whoami = (c: ClientProxy) => box.run(ids, () => ask(c, "whoami", hello));
    show("A. same process", await whoami(here));
    show("A. child process", await whoami(there));
    show("B. envelope, child", await box.run(ids, () =>
      ask(there, "work", seal({ n: 1 }))));
    try { seal({ n: 1 }); } catch (e) {
      show("B. seal, no tenant", (e as Error).message);
    }
    show("B. open, no tenant", await refused(there, { payload: { n: 1 } }));
    there.setOnDispatchHook((packet) => {
      const store = box.getStore();
      if (store !== undefined) packet.metadata = { ...store };
    });
    show("C. hooks, box bo", await box.run({ tenant: "bo", requestId: "r-2" }, () =>
      ask(there, "meta", { n: 1 })));
    show("C. hooks, no box", await ask(there, "meta", { n: 1 }));
  } finally {
    here.close();
    there.close();
    await local.app.close();
    const gone = new Promise<void>((resolve) => child.once("exit", () => resolve()));
    child.kill();
    await gone;
  }
}
