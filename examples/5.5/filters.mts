// file: examples/5.5/filters.mts
import {
  Catch, Controller, Get, HttpException, Module, NotFoundException, Post, StreamableFile,
} from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { APP_FILTER, NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Response } from "express";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { handleError, HttpError, toKnownError } from "../5.2/handle-error-cut.mts";
import type { Log } from "../5.2/handle-error-cut.mts";

const lines: string[] = [];
const log: Log = (level, _message, fields) =>
  void lines.push(`${level} ${JSON.stringify(fields)}`);
let calls = 0;

// A body-parser failure arrives as an HttpException whose `cause` is the parser's error.
function unwrap(exception: unknown): unknown {
  if (!(exception instanceof HttpException)) return exception;
  if (exception.cause !== undefined) return toKnownError(exception.cause);
  const { error } = exception.getResponse() as { error?: { code?: unknown } };
  const status = exception.getStatus();
  const code = typeof error?.code === "string" ? error.code : `HTTP_${status}`;
  return new HttpError(status, code, "request refused");
}

@Catch()
class AppExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    calls += 1;
    handleError(host.switchToHttp().getResponse<Response>(), unwrap(exception), log);
  }
}

const chunks = async function* (fail: boolean): AsyncGenerator<string> {
  if (fail) throw new Error("secret detail");
  yield "one\n";
  throw new Error("secret detail");
};

@Controller("t")
class Orders {
  @Get("gone") gone(): never {
    throw new NotFoundException({ error: { code: "ORDER_NOT_FOUND" } });
  }
  @Get("bug") bug(): never { throw new Error("secret detail"); }
  @Post("echo") echo(): string { return "ok"; }
  @Get("stream-before") before(): StreamableFile {
    return new StreamableFile(Readable.from(chunks(true)));
  }
  @Get("stream-after") after(): StreamableFile {
    return new StreamableFile(Readable.from(chunks(false)));
  }
  @Get(":ref") one(): string { return "one"; }
}

@Module({
  controllers: [Orders],
  providers: [{ provide: APP_FILTER, useClass: AppExceptionFilter }],
})
class App {}

const app = await NestFactory.create<NestExpressApplication>(App,
  { logger: false, abortOnError: false, bodyParser: false });
app.useBodyParser("json", { limit: 64 });
await app.listen(0, "127.0.0.1");
const { port } = app.getHttpServer().address() as AddressInfo;
const call = async (method: string, path: string, body?: string) => {
  const before = calls;
  let seen: string;
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method, body, headers: body ? { "content-type": "application/json" } : {},
      signal: AbortSignal.timeout(2000),
    });
    seen = `${res.status} ${await res.text()}`;
  } catch (error) {
    seen = `client ${(error as Error).constructor.name}`;
  }
  console.log(`${method} ${path}: ${seen}\n  filter ran: ${calls > before}`);
};
try {
  await call("GET", "/t/gone");
  await call("GET", "/t/bug");
  await call("GET", "/nowhere");
  await call("POST", "/t/echo", "{");
  await call("POST", "/t/echo", JSON.stringify({ pad: "x".repeat(100) }));
  await call("GET", "/t/%E0%A4%A");
  await call("GET", "/t/stream-before");
  await call("GET", "/t/stream-after");
  console.log(lines.join("\n"));
} finally {
  await app.close();
}
