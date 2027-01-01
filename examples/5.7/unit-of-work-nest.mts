// file: examples/5.7/unit-of-work-nest.mts
// `@Transactional()` and the interceptor that opens the unit (Section 5.5.7). Route 1
// is a batch: the bad second order drops the first. Route 2 is the mistake: a header
// set before a commit that then fails. Port 0: the system picks a free port.
import "reflect-metadata";
import { BadRequestException, Body, Controller, Inject } from "@nestjs/common";
import { Injectable, Module, Post, Res, SetMetadata } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { APP_INTERCEPTOR, NestFactory, Reflector } from "@nestjs/core";
import { from, lastValueFrom } from "rxjs";
import type { Observable } from "rxjs";
import { createMemoryAdapter } from "./memory-adapter.mts";
import { makeOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";
import { CurrentUnit, TransactionManager } from "./unit-of-work.mts";
import { createUnitRepository } from "./unit-of-work.mts";

const TRANSACTIONAL = "acme:transactional";
const Transactional = () => SetMetadata(TRANSACTIONAL, true);

@Injectable()
class TransactionInterceptor implements NestInterceptor {
  readonly manager: TransactionManager;
  readonly reflector: Reflector;
  constructor(manager: TransactionManager, reflector: Reflector) {
    this.manager = manager;
    this.reflector = reflector;
  }
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const marked = this.reflector.getAllAndOverride<boolean | undefined>(
      TRANSACTIONAL, [context.getHandler(), context.getClass()]);
    if (marked !== true) return next.handle();
    return from(this.manager.run(() => lastValueFrom(next.handle())));
  }
}

const memory = createMemoryAdapter({ tenant: () => "t-a" });
let failCommit = false; // flips the adapter's putAll to a failing one for route 2
const adapter: OrderRepository = {
  ...memory,
  putAll: async (orders) => {
    if (failCommit) throw new Error("store unavailable");
    return memory.putAll(orders);
  },
};
const current = new CurrentUnit();
const ORDERS = Symbol("ORDERS");

@Controller()
class BatchController {
  readonly orders: OrderRepository;
  constructor(@Inject(ORDERS) orders: OrderRepository) {
    this.orders = orders;
  }
  @Post("batch") @Transactional()
  async batch(@Body() body: { refs: string[] }) {
    for (const ref of body.refs) {
      await this.orders.put(makeOrder(ref));
      if (ref === "") throw new BadRequestException("an order has no ref");
    }
    return { stored: body.refs.length };
  }
  @Post("one") @Transactional()
  async one(@Res({ passthrough: true }) res: { setHeader(n: string, v: string): void }) {
    res.setHeader("Location", "/orders/PO-1"); // set before the commit
    await this.orders.put(makeOrder("PO-1"));
    return { ref: "PO-1" };
  }
}

@Module({
  controllers: [BatchController],
  providers: [
    { provide: ORDERS, useValue: createUnitRepository(adapter, current) },
    { provide: TransactionManager, useValue: new TransactionManager(adapter, current) },
    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },
  ],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0);
  const base = await app.getUrl();
  const post = (path: string, body: unknown) => fetch(`${base}${path}`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  });
  const count = async (): Promise<number> => (await memory.list(0, 100)).items.length;

  let res = await post("/batch", { refs: ["PO-1", ""] });
  console.log("batch with a bad second order:", res.status, "stored:", await count());
  res = await post("/batch", { refs: ["PO-1", "PO-2", "PO-3"] });
  console.log("batch of three:", res.status, await res.text(), "stored:", await count());

  failCommit = true;
  res = await post("/one", {});
  console.log("one order, the commit fails:", res.status, "Location:",
    res.headers.get("location"));
} finally {
  await app.close();
}
