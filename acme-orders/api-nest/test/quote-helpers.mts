// file: acme-orders/api-nest/test/quote-helpers.mts
// Shared by the tests of Chapter 5.9: the quote and audit service on port 0, the real API
// (`AppModule.register`: request id, body parser, pipeline, tenant module, orders, the
// Quotes module) in front of it, and a fake client for the tests that need no socket.
// No fixed port, no sleep: a test that needs the service slow holds a handler on a gate.
import type { AddressInfo, Server } from "node:net";
import type { TestContext } from "node:test";
import { Module } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Transport } from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions } from "@nestjs/microservices";
import { Test } from "@nestjs/testing";
import type { TestingModule } from "@nestjs/testing";
import { of, throwError } from "rxjs";
import type { Observable } from "rxjs";
import { AppModule } from "../src/app.module.mts";
import { startService } from "../src/quote/service.mts";
import type { RunningService } from "../src/quote/service.mts";
import { TOKEN, rowsLogger } from "./helpers.mts";
import type { Row } from "./helpers.mts";

export interface Api {
  readonly base: string;
  readonly rows: Row[];
  readonly until: (check: () => boolean) => Promise<void>;
  readonly moduleRef: TestingModule;
}
export interface QuotesApp extends Api {
  readonly service: RunningService;
  readonly serviceRows: Row[]; // what the service logged, apart from the API's rows
}

// Resolves when `check` holds, tested again every time the logger writes a row: a wait
// for an event, never for a clock time. (`jobs-helpers.mts` has the same function but
// does not export it, and the closed Section 5.8.11 prints that file.)
function watched(rows: Row[]): (check: () => boolean) => Promise<void> {
  const waiters = new Set<() => void>();
  const push = rows.push.bind(rows);
  rows.push = (...items: Row[]): number => {
    const length = push(...items);
    for (const waiter of [...waiters]) waiter();
    return length;
  };
  return (check) => new Promise<void>((resolve) => {
    const test = (): void => {
      if (!check()) return;
      waiters.delete(test);
      resolve();
    };
    waiters.add(test);
    test();
  });
}

// The real app with the Quotes module pointed at the given port. It closes when the
// test ends. It is built with `AppModule.register`, not a list of modules: the request
// id middleware is mounted by `AppModule.configure`, and a hand-made list leaves it out.
export async function startApi(
  t: TestContext,
  options: {
    readonly port: number;
    readonly auditPort?: number; // the audit service's port, when it is another one
    readonly deadlineMs?: number;
  },
): Promise<Api> {
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register({
      env: { API_TOKEN: TOKEN }, logger, adapter: "memory",
      quotes: {
        quoteService: { port: options.port },
        auditService: { port: options.auditPort ?? options.port },
        ...(options.deadlineMs === undefined ? {} : { deadlineMs: options.deadlineMs }),
      },
    })],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
  t.after(() => app.close(), { timeout: 10_000 });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, rows, until: watched(rows), moduleRef };
}

// The service on port 0 and the API in front of it. `down` closes the service before
// the first call: its port stays known and nobody listens there.
export async function startQuotes(
  t: TestContext,
  options: { readonly deadlineMs?: number; readonly down?: boolean } = {},
): Promise<QuotesApp> {
  const { logger, rows: serviceRows } = rowsLogger();
  const service = await startService(logger);
  // hooks run in the order they are registered: the service closes, then the API
  t.after(() => service.close(), { timeout: 10_000 });
  const api = await startApi(t, {
    port: service.port,
    ...(options.deadlineMs === undefined ? {} : { deadlineMs: options.deadlineMs }),
  });
  if (options.down === true) await service.close();
  return { ...api, service, serviceRows };
}

// A stand-in service: the given handler classes on port 0, closed when the test ends. A
// test uses it for a service that counts what it receives, or that answers slowly.
export async function startStub(
  t: TestContext,
  handlers: Array<Type<unknown>>,
): Promise<{ readonly port: number }> {
  @Module({ controllers: handlers })
  class StubService {}
  const stub = await NestFactory.createMicroservice<MicroserviceOptions>(StubService, {
    transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 }, logger: false,
  });
  await stub.listen();
  t.after(() => stub.close(), { timeout: 10_000 });
  return { port: (stub.unwrap<Server>().address() as AddressInfo).port };
}

// A ClientProxy that answers from a function: no socket, no service.
export function fakeClient(
  answer: (pattern: string, data: unknown) => Observable<unknown>,
): ClientProxy {
  return {
    send: (pattern: string, data: unknown) => answer(pattern, data),
    emit: (pattern: string, data: unknown) => answer(pattern, data),
  } as unknown as ClientProxy;
}
export const replies = <T,>(value: T): Observable<T> => of(value);
export const fails = (error: unknown): Observable<never> => throwError(() => error);
