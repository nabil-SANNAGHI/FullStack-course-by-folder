// file: examples/5.9/testing.mts
// Testing a microservice (Section 5.9.10), three levels. Level 1 calls the handler
// method; level 2 runs a real TCP service on port 0 with a real client whose port comes
// from `registerAsync` with `extraProviders`; level 3 is a fake client with no socket.
// Port 0 for every listener, nothing prints a port, nothing sleeps.
import "reflect-metadata";
import * as net from "node:net";
import { Controller, Inject, Injectable } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  ClientsModule, MessagePattern, Payload, Transport,
} from "@nestjs/microservices";
import type { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom, of, throwError } from "rxjs";
import type { Observable } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(30)} ${text}`);
};

@Injectable()
class Pricer {
  total(n: number): number { return n * 2; }
}

@Controller()
class QuoteHandler {
  readonly pricer: Pricer;
  constructor(pricer: Pricer) { this.pricer = pricer; }
  @MessagePattern("quote")
  quote(@Payload() data: { n: number }): { total: number } {
    return { total: this.pricer.total(data.n) };
  }
}

const QUOTES = Symbol("QUOTES");
@Injectable()
class Gateway {
  readonly client: ClientProxy;
  constructor(@Inject(QUOTES) client: ClientProxy) { this.client = client; }
  quote(n: number): Promise<{ total: number }> {
    return firstValueFrom(this.client.send("quote", { n }));
  }
}

// level 1: the handler is a class; no transport
show("1 handler called directly", new QuoteHandler(new Pricer()).quote({ n: 21 }));

// level 2: a real service on port 0, `overrideProvider` swaps the pricer
const serviceModule = await Test.createTestingModule({
  controllers: [QuoteHandler], providers: [Pricer],
}).overrideProvider(Pricer).useValue({ total: (n: number) => n + 1000 }).compile();
const service = serviceModule.createNestMicroservice({
  transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 }, logger: false,
});
await service.listen();
const tcp = service.unwrap<net.Server>();
const port = (tcp.address() as net.AddressInfo).port;
const sockets = (): Promise<number> =>
  new Promise((resolve) => tcp.getConnections((_e, n) => resolve(n)));

const apiModule = await Test.createTestingModule({
  imports: [ClientsModule.registerAsync([{
    name: QUOTES,
    extraProviders: [{ provide: "PORT", useValue: port }],
    inject: ["PORT"],
    useFactory: (p: number) => ({
      transport: Transport.TCP, options: { host: "127.0.0.1", port: p },
    }),
  }])],
  providers: [Gateway],
}).compile();
const api = apiModule.createNestApplication({ logger: false });
await api.init();
try {
  show("2 service, override n + 1000", await api.get(Gateway).quote(21));
  show("2 sockets open on the service", await sockets());
  // broken: a second listener on the port the first one holds (a fixed port, in short)
  await new Promise<void>((resolve) => {
    const second = net.createServer();
    second.once("error", (e: NodeJS.ErrnoException) => {
      show("2 second listener, same port", String(e.code));
      resolve();
    });
    second.listen(port, "127.0.0.1");
  });
} finally {
  await api.close();
  // the client's close reaches the service a moment later: yield until it has
  while ((await sockets()) > 0) await new Promise<void>((r) => setImmediate(r));
  show("2 sockets after api.close()", await sockets());
  await service.close();
}

// level 3: a fake client with `send` only; no service, no socket
const fake = {
  send: <T,>(_pattern: unknown, data: unknown): Observable<T> =>
    (data as { n: number }).n < 0
      ? throwError(() => ({ code: "INVALID_INPUT" }))
      : of({ total: 7 } as T),
};
const gateway = new Gateway(fake as ClientProxy);
show("3 fake client, n = 1", await gateway.quote(1));
await gateway.quote(-1).catch((e: unknown) => show("3 fake client, n = -1", e));
