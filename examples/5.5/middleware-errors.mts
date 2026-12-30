// file: examples/5.5/middleware-errors.mts
import { Catch, Controller, Get, HttpException, Module } from "@nestjs/common";
import type {
  ArgumentsHost, CanActivate, ExceptionFilter, MiddlewareConsumer, NestModule,
} from "@nestjs/common";
import { APP_FILTER, APP_GUARD, NestFactory } from "@nestjs/core";
import { AsyncLocalStorage } from "node:async_hooks";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

type Next = (error?: unknown) => void;
const requestId = new AsyncLocalStorage<string>();
const seen: string[] = [];
const note = (where: string): void => void seen.push(`${where}=${requestId.getStore()}`);

class Guard implements CanActivate {
  canActivate(): boolean {
    note("guard");
    return true;
  }
}

@Catch()
class CatchAll implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    note("filter");
    const kind = error instanceof HttpException ? `HttpException ${error.getStatus()}`
      : error instanceof Error ? `Error ${error.message}` : `${typeof error} ${error}`;
    host.switchToHttp().getResponse<ServerResponse & { status(n: number): {
      json(body: unknown): void } }>().status(599).json({ kind });
  }
}

@Controller()
class Orders {
  @Get("ctx")
  async ctx(): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 5));
    note("handler");
    return "ok";
  }
  @Get("boom")
  boom(): string {
    return "unreachable";
  }
}

let mode = "throw";
const failing = (_req: IncomingMessage, _res: ServerResponse, next: Next): void => {
  if (mode === "throw") throw new Error("middleware threw");
  if (mode === "string") throw "just a string";
  next(new HttpException("teapot", 418));
};

@Module({
  controllers: [Orders],
  providers: [{ provide: APP_GUARD, useClass: Guard },
    { provide: APP_FILTER, useClass: CatchAll }],
})
class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply((_q: IncomingMessage, _r: ServerResponse, next: Next) =>
      requestId.run("r1", next)).forRoutes("{*splat}");
    consumer.apply(failing).forRoutes("boom");
  }
}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const get = async (path: string) =>
    fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(2000) });
  await get("/ctx");
  console.log(`context: ${seen.join(" ")}`);
  for (mode of ["throw", "string", "next"]) {
    seen.length = 0;
    const res = await get("/boom");
    const guardRan = seen.some((s) => s.startsWith("guard"));
    console.log(`${mode}: ${res.status} ${await res.text()} guard ran: ${guardRan}`);
  }
} finally {
  await app.close();
}
