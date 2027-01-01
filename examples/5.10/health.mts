// file: examples/5.10/health.mts
// Terminus on the details route (Section 5.10.3): the 200 and the 503 body, one source
// for /readyz and /health/details, a check that throws, a check held past withTimeout,
// the details route without its catch, and the exports that are gone. Port 0, never
// printed; the held check waits on a promise that never settles, so only Terminus's own
// 20 ms deadline ends it; `responseTime` is left out. `CutFilter` stands for the lab's
// global filter (acme-orders/api-nest/src/pipeline/known-error.mts, Section 5.5.9): a
// 5xx HttpException becomes `{ error: { code: "INTERNAL" } }`.
import "reflect-metadata";
import {
  Catch, Controller, Get, HttpException, Module, Res, ServiceUnavailableException,
} from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { APP_FILTER, NestFactory } from "@nestjs/core";
import * as terminus from "@nestjs/terminus";
import {
  HealthCheck, HealthCheckService, HealthIndicatorService, TerminusModule,
} from "@nestjs/terminus";
import type { HealthCheckResult } from "@nestjs/terminus";
import type { Response } from "express";
import type { AddressInfo } from "node:net";
import {
  HealthDetailsController, READINESS, ReadinessIndicator,
} from "./terminus-cut.mts";
import type { Snapshot } from "./terminus-cut.mts";

const ready: Snapshot = { state: "ready", reasons: [] };
const world = { snap: ready, gate: Promise.resolve() };
const source = async (): Promise<Snapshot> => world.snap;

@Controller()
class ReadyzController { // stands for /readyz, which Part 04 answers in front of Nest
  @Get("readyz")
  async readyz(@Res({ passthrough: true }) res: Response): Promise<{ status: string }> {
    const ready = (await source()).reasons.length === 0;
    res.status(ready ? 200 : 503);
    return { status: ready ? "ready" : "not ready" };
  }
}

// The catch of the lab's controller, as a helper for these two routes.
async function keep503(res: Response, run: Promise<HealthCheckResult>) {
  try {
    return await run;
  } catch (error) {
    if (!(error instanceof ServiceUnavailableException)) throw error;
    res.status(503);
    return error.getResponse() as HealthCheckResult;
  }
}

@Controller("health")
class TryController {
  private readonly health: HealthCheckService;
  private readonly readiness: ReadinessIndicator;
  private readonly service: HealthIndicatorService;
  constructor(h: HealthCheckService, r: ReadinessIndicator, s: HealthIndicatorService) {
    this.health = h; this.readiness = r; this.service = s;
  }
  @Get("broken") @HealthCheck()
  broken(@Res({ passthrough: true }) res: Response) {
    return keep503(res, this.health.check([() =>
      this.service.check("broken").attempt(() => {
        throw new Error("no route to host");
      })]));
  }
  @Get("slow") @HealthCheck()
  slow(@Res({ passthrough: true }) res: Response) {
    return keep503(res, this.health.check([() =>
      this.service.check("slow").attempt(() => world.gate).withTimeout(20)]));
  }
  @Get("draft") @HealthCheck() // the first draft: no catch
  draft() { return this.health.check([() => this.readiness.check("readiness")]); }
}

@Catch()
class CutFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const code = status >= 500 ? "INTERNAL" : "BAD_REQUEST";
    host.switchToHttp().getResponse<Response>().status(status).json({ error: { code } });
  }
}

@Module({
  imports: [TerminusModule.forRoot({ logger: false, errorLogStyle: "json" })],
  controllers: [HealthDetailsController, ReadyzController, TryController],
  providers: [ReadinessIndicator, { provide: READINESS, useValue: source }],
})
class AppModule {}

@Module({
  imports: [AppModule],
  providers: [{ provide: APP_FILTER, useClass: CutFilter }],
})
class Root {}

const app = await NestFactory.create(Root, { logger: false, abortOnError: false });
await app.listen(0, "127.0.0.1");
const base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
const omitTime = (k: string, v: unknown): unknown =>
  (k === "responseTime" ? undefined : v);
// Prints the status, then `status`, `info` and `error` of the body; `details` is
// `info` and `error` together, and `responseTime` is left out (it is a duration).
async function get(path: string): Promise<void> {
  const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(5_000) });
  const body = (await res.json()) as Record<string, unknown>;
  console.log(`GET ${path} -> ${res.status}`);
  if (body["details"] === undefined) return console.log(`  ${JSON.stringify(body)}`);
  const { status, info, error } = body;
  console.log(`  status ${JSON.stringify(status)}`);
  console.log(`  info   ${JSON.stringify(info, omitTime)}`);
  console.log(`  error  ${JSON.stringify(error, omitTime)}`);
}
try {
  console.log("== 1. one source, two routes");
  await get("/readyz");
  await get("/health/details");
  world.snap = { state: "ready", reasons: ["data directory"] };
  await get("/readyz");
  await get("/health/details");
  world.snap = ready;
  console.log("== 2. a check that throws, a check held past withTimeout(20)");
  await get("/health/broken");
  world.gate = new Promise<void>(() => undefined);
  await get("/health/slow");
  console.log("== 3. the first draft, without the catch");
  world.snap = { state: "draining", reasons: ["draining"] };
  await get("/health/draft");
} finally {
  await app.close();
}
console.log("== 4. the v11 API is not exported");
console.log(`HealthIndicator: ${"HealthIndicator" in terminus}`);
console.log(`HealthCheckError: ${"HealthCheckError" in terminus}`);
console.log(`HealthIndicatorService: ${"HealthIndicatorService" in terminus}`);
