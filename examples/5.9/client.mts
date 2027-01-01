// file: examples/5.9/client.mts
// The client (Section 5.9.4). A service with a held handler (a gate, Section 5.8.2)
// and a `charge` that counts its side effect; an API module whose client comes from
// `ClientsModule.registerAsync` and a wrapper that gives every call a deadline. Port
// 0, nothing printed of a port; no clock: the one deadline is held handler against it.
import "reflect-metadata";
import * as net from "node:net";
import { Controller, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, ClientsModule, MessagePattern, RpcException, Transport,
} from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom, retry, timeout } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(38)} ${text}`);
};
let release!: () => void;
const hold = new Promise<void>((resolve) => { release = resolve; });
let finished!: () => void;
const slowDone = new Promise<void>((resolve) => { finished = resolve; });
let charged = 0;

@Controller()
class Handlers {
  @MessagePattern("slow")
  async slow(): Promise<string> {
    await hold;
    finished();
    return "late reply";
  }

  @MessagePattern("charge")
  charge(): { charged: number } {
    charged += 1; // the side effect happens before the failure
    if (charged < 3) throw new RpcException("try again");
    return { charged };
  }

  @MessagePattern("barrier")
  barrier(): string {
    return "barrier";
  }
}

@Module({ controllers: [Handlers] })
class ServiceModule {}

@Injectable()
class QuoteClient {
  private readonly client: ClientProxy;
  constructor(@Inject("QUOTES") client: ClientProxy) { this.client = client; }

  call<T>(pattern: string, deadlineMs: number, retries = 0): Promise<T> {
    return firstValueFrom(
      this.client.send<T>(pattern, {}).pipe(timeout(deadlineMs), retry(retries)),
    );
  }
}

const service = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port: 0 },
  logger: false,
  abortOnError: false,
});
await service.listen();
const tcp = service.unwrap<net.Server>();
const port = (tcp.address() as net.AddressInfo).port;
const sockets = (): Promise<number> =>
  new Promise((resolve) => tcp.getConnections((_e, n) => resolve(n)));

@Module({
  imports: [ClientsModule.registerAsync([{
    name: "QUOTES",
    extraProviders: [{ provide: "PORT", useValue: port }],
    inject: ["PORT"],
    useFactory: (p: number) => ({
      transport: Transport.TCP, options: { host: "127.0.0.1", port: p },
    }),
  }])],
  providers: [QuoteClient],
})
class ApiModule {}

const api = await NestFactory.create(ApiModule, { logger: false, abortOnError: false });
await api.init();
const quotes = api.get(QuoteClient);
const raw = api.get<ClientProxy>("QUOTES");
const loose = ClientProxyFactory.create({
  transport: Transport.TCP, options: { host: "127.0.0.1", port },
});
try {
  // broken: no deadline against a handler that has not answered
  const noDeadline = firstValueFrom(raw.send("slow", {}));
  const first = await Promise.race([noDeadline, quotes.call("barrier", 1000)]);
  show("no deadline, first to settle", first as string);

  const failure = await quotes.call("slow", 20).catch((e: Error) => e.name);
  show("with a deadline", failure);
  release();
  await slowDone;
  show("handler finished afterwards", true);
  show("the first call settled too", await noDeadline);

  show("retry twice on charge", await quotes.call("charge", 1000, 2));
  show("side effects done", charged);

  await loose.connect();
  show("sockets, two clients", await sockets());
} finally {
  release();
  await api.close();
  while ((await sockets()) > 1) await new Promise<void>((r) => setImmediate(r));
  show("after api.close()", await sockets());
  loose.close();
  await service.close();
}
