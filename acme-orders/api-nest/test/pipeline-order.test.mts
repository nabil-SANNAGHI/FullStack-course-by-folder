// file: acme-orders/api-nest/test/pipeline-order.test.mts
// The order of Section 5.5.2 (and the unit's place in it, Section 5.7.12), recorded on
// the real elements. Each spy pushes a name and calls the original, so the production
// PipelineModule is what is under test: swap two bindings in it and this test fails.
// The spies are installed before the application is built, because Nest binds a
// filter's `catch` while it builds.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Body, Controller, Module, Post } from "@nestjs/common";
import type {
  ArgumentMetadata, CallHandler, ExecutionContext, MiddlewareConsumer, NestModule,
} from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { Test } from "@nestjs/testing";
import type { AddressInfo } from "node:net";
import { tap } from "rxjs";
import { BearerGuard } from "../src/auth/bearer.guard.mts";
import { orderBody } from "../src/orders/orders.dto.mts";
import type { OrderBodyDto } from "../src/orders/orders.dto.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import { TransactionInterceptor } from "../src/data/transactional.mts";
import { AppExceptionFilter } from "../src/pipeline/app-exception.filter.mts";
import { ContractPipe } from "../src/pipeline/contract-pipe.mts";
import { LoggingInterceptor } from "../src/pipeline/logging.interceptor.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { TimeoutInterceptor } from "../src/pipeline/timeout.interceptor.mts";
import { TOKEN, order, rowsLogger } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };
const trace: string[] = [];

@Controller("recorded")
class Recorded {
  @Post()
  make(@Body({ schema: orderBody }) body: OrderBodyDto): OrderBodyDto {
    trace.push("handler");
    return body;
  }
}

@Module({ controllers: [Recorded] })
class RecordedModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    const middleware = (_req: Request, _res: Response, next: NextFunction): void => {
      trace.push("middleware");
      next();
    };
    consumer.apply(middleware).forRoutes("{*splat}");
  }
}

type Intercepting = LoggingInterceptor | TransactionInterceptor | TimeoutInterceptor;

// An interceptor's name goes in with its call and out with its answer or its error.
function spy(t: TestContext, target: Intercepting, name: string): void {
  const original = target.intercept;
  t.mock.method(target, "intercept", function (
    this: Intercepting, context: ExecutionContext, next: CallHandler,
  ) {
    trace.push(`${name} in`);
    return original.call(this, context, next).pipe(tap({
      next: () => trace.push(`${name} out`),
      error: () => trace.push(`${name} error`),
    }));
  });
}

test("a request meets the six elements in the order of Section 5.5.2", limit,
  async (t) => {
    trace.length = 0;
    spy(t, LoggingInterceptor.prototype, "logging");
    spy(t, TransactionInterceptor.prototype, "transaction");
    spy(t, TimeoutInterceptor.prototype, "timeout");
    const guard = BearerGuard.prototype.canActivate;
    t.mock.method(BearerGuard.prototype, "canActivate", function (
      this: BearerGuard, context: ExecutionContext,
    ) {
      trace.push("guard");
      return guard.call(this, context);
    });
    const pipe = ContractPipe.prototype.transform;
    t.mock.method(ContractPipe.prototype, "transform", function (
      this: ContractPipe, value: unknown, metadata: ArgumentMetadata,
    ) {
      trace.push("pipe");
      return pipe.call(this, value, metadata);
    });
    const filter = AppExceptionFilter.prototype.catch;
    t.mock.method(AppExceptionFilter.prototype, "catch", function (
      this: AppExceptionFilter, ...args: Parameters<AppExceptionFilter["catch"]>
    ) {
      trace.push("filter");
      return filter.apply(this, args);
    });
    const { logger } = rowsLogger();
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN }, logger }),
        DataModule.register({ adapter: "memory" }), PipelineModule, RecordedModule],
    }).compile();
    const app = moduleRef.createNestApplication({ logger: false });
    t.after(() => app.close());
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    const post = (body: string, headers: Record<string, string>) =>
      fetch(`http://127.0.0.1:${port}/recorded`, {
        method: "POST", headers: { "content-type": "application/json", ...headers }, body,
      });
    const meets = async (body: string, headers: Record<string, string>) => {
      trace.length = 0;
      const { status } = await post(body, headers);
      return { status, trace: [...trace] };
    };

    assert.deepEqual(await meets(JSON.stringify(order("PO-1")), bearer), {
      status: 201,
      trace: ["middleware", "guard", "logging in", "transaction in", "timeout in",
        "pipe", "handler", "timeout out", "transaction out", "logging out"],
    });
    // Refused by the guard: nothing after it runs but the filter.
    assert.deepEqual(await meets("{}", {}), {
      status: 401, trace: ["middleware", "guard", "filter"],
    });
    // Refused by the pipe: the error travels back out through the three interceptors.
    assert.deepEqual(await meets("{}", bearer), {
      status: 400,
      trace: ["middleware", "guard", "logging in", "transaction in", "timeout in", "pipe",
        "timeout error", "transaction error", "logging error", "filter"],
    });
  });
