// file: examples/5.9/errors.mts
// Errors across the wire (Section 5.9.5). One service whose handlers fail six ways, a
// filter that turns an application error into an object that crosses, a guard that
// reads the RPC context, and a client wrapper that translates what comes back. Port 0,
// nothing printed of a port or an address; no clock.
import "reflect-metadata";
import * as net from "node:net";
import {
  Catch, Controller, Injectable, Module, UseFilters, UseGuards,
} from "@nestjs/common";
import type {
  ArgumentsHost, CanActivate, ExceptionFilter, ExecutionContext,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, MessagePattern, Payload, RpcException, Transport,
} from "@nestjs/microservices";
import type { ClientProxy, MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom, throwError } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(22)} ${text}`);
};

// A CUT COPY of AppError (Section 1.7.2, examples/1.7/app-error.mts): the same `code`
// and `retryable`, with the three codes this example uses.
type Code = "INVALID_INPUT" | "NOT_FOUND" | "SUPPLIER_UNAVAILABLE";
class AppError extends Error {
  name = "AppError";
  readonly code: Code;
  readonly retryable: boolean;
  constructor(code: Code, message: string, retryable = false) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

let entered!: () => void;
const inside = new Promise<void>((resolve) => { entered = resolve; });
let release!: () => void;
const hold = new Promise<void>((resolve) => { release = resolve; });

@Catch(AppError)
class AppErrorToRpc implements ExceptionFilter {
  catch(error: AppError, host: ArgumentsHost) {
    show("filter getType()", host.getType());
    const { code, message } = error;
    return throwError(() => ({ status: "error", code, message }));
  }
}

@Injectable()
class RpcOnly implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    show("guard getType()", context.getType());
    const data = context.switchToRpc().getData<{ allow?: boolean }>();
    show("guard getData()", data);
    return data.allow === true;
  }
}

@Controller()
@UseFilters(AppErrorToRpc)
class Handlers {
  @MessagePattern("plain")
  plain(): never {
    throw new Error("database password is hunter2");
  }

  @MessagePattern("coded")
  coded(): never {
    throw new RpcException({ code: "INVALID_INPUT", message: "sku is unknown" });
  }

  @MessagePattern("text")
  text(): never {
    throw new RpcException("sku is unknown");
  }

  @MessagePattern("held")
  async held(): Promise<string> {
    entered(); // the handler is running
    await hold;
    return "late";
  }

  @MessagePattern("app")
  app(): never {
    throw new AppError("NOT_FOUND", "no order");
  }

  @MessagePattern("guarded")
  @UseGuards(RpcOnly)
  guarded(@Payload() data: unknown): unknown {
    return { reached: data };
  }
}

@Module({ controllers: [Handlers], providers: [RpcOnly, AppErrorToRpc] })
class ServiceModule {}

// The wrapper of Section 5.9.4, now translating: a coded object becomes an AppError,
// a refused or cut connection is retryable, anything else is a bug, rethrown.
const translate = (e: unknown): unknown => {
  const wire = e as { code?: Code; message?: string };
  if (wire.code === "INVALID_INPUT" || wire.code === "NOT_FOUND") {
    return new AppError(wire.code, String(wire.message));
  }
  if (e instanceof Error && /ECONNREFUSED|Connection closed/.test(e.message)) {
    return new AppError("SUPPLIER_UNAVAILABLE", "quote service is down", true);
  }
  return e;
};
const call = (
  client: ClientProxy, pattern: string, data: unknown = {},
): Promise<unknown> => firstValueFrom(client.send(pattern, data));
const raw = async (client: ClientProxy, pattern: string, data?: unknown) => {
  try {
    return `ok ${JSON.stringify(await call(client, pattern, data))}`;
  } catch (e) {
    return `failed ${JSON.stringify(e)}`;
  }
};
const wrapped = async (client: ClientProxy, pattern: string) => {
  try { return await call(client, pattern); } catch (e) {
    const t = translate(e);
    return t instanceof AppError
      ? { name: t.name, code: t.code, retryable: t.retryable } : { bug: t };
  }
};

const service = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port: 0 },
  logger: false,
  abortOnError: false,
});
await service.listen();
const port = (service.unwrap<net.Server>().address() as net.AddressInfo).port;
const open = (p: number): ClientProxy => ClientProxyFactory.create({
  transport: Transport.TCP, options: { host: "127.0.0.1", port: p },
});
const client = open(port);
let closed = false;
try {
  await client.connect();
  show("plain Error", await raw(client, "plain"));
  show("RpcException coded", await raw(client, "coded"));
  show("RpcException string", await raw(client, "text"));
  show("AppError + filter", await raw(client, "app"));
  show("guard returns false", await raw(client, "guarded", { allow: false }));
  show("guard returns true", await raw(client, "guarded", { allow: true }));

  // level 1: the filter alone, no transport, a stand-in host
  const host = { getType: () => "rpc" } as unknown as ArgumentsHost;
  const direct = await firstValueFrom(
    new AppErrorToRpc().catch(new AppError("NOT_FOUND", "no order"), host),
  ).catch((e: unknown) => e);
  show("level 1, filter alone", direct);

  show("wrapper, coded", await wrapped(client, "coded"));
  show("wrapper, plain", await wrapped(client, "plain"));

  // the service closes while a request is in flight: the caller hears "Connection closed"
  const pending = wrapped(client, "held");
  await inside;
  await service.close();
  closed = true;
  show("wrapper, cut mid-call", await pending);
} finally {
  release();
  client.close();
  if (!closed) await service.close();
}
// a service that is down: the port the closed service had
const down = open(port);
try {
  show("wrapper, down", await wrapped(down, "app"));
} finally {
  down.close();
}
