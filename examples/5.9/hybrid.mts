// file: examples/5.9/hybrid.mts
// The hybrid application (Section 5.9.8). One process, two doors: an HTTP route and a
// TCP message pattern behind one provider. A cut copy of the Acme `BearerGuard`
// (acme-orders/api-nest/src/auth/bearer.guard.mts) is a global guard; the run shows
// where it runs under `inheritAppConfig` false, true, and true with a `getType()` check.
// Port 0 for both doors, nothing printed of a port; no clock.
import "reflect-metadata";
import * as net from "node:net";
import {
  Catch, Controller, Get, Injectable, Module, UnauthorizedException,
} from "@nestjs/common";
import type {
  ArgumentsHost, CanActivate, ExecutionContext,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  BaseRpcExceptionFilter, ClientProxyFactory, MessagePattern, Payload, Transport,
} from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(17)} ${text}`);
};
const seen: string[] = [];
let cause = "";

// the cut: the guard reads the HTTP header; `checksType` is the one-line fix
@Injectable()
class BearerGuard implements CanActivate {
  readonly checksType: boolean;
  constructor(checksType: boolean) { this.checksType = checksType; }
  canActivate(context: ExecutionContext): boolean {
    seen.push(`guard in ${context.getType()}`);
    if (this.checksType && context.getType() !== "http") return true;
    const request = context.switchToHttp()
      .getRequest<{ headers: { authorization?: string } }>();
    if (request.headers.authorization !== "Bearer demo") {
      throw new UnauthorizedException();
    }
    return true;
  }
}

@Catch(TypeError)
class TypeErrorFilter extends BaseRpcExceptionFilter {
  catch(error: TypeError, host: ArgumentsHost) {
    seen.push(`filter in ${host.getType()}`);
    cause = `${error.name}: ${error.message}`;
    return super.catch(error, host);
  }
}

// one provider, two doors
@Injectable()
class Pricing { price(n: number): { total: number } { return { total: n * 2 }; } }
@Controller()
class Doors {
  readonly pricing: Pricing;
  constructor(pricing: Pricing) { this.pricing = pricing; }
  @Get("quote") http() { return this.pricing.price(5); }
  @MessagePattern("quote") message(@Payload() data: { n: number }) {
    return this.pricing.price(data.n);
  }
}
@Module({ controllers: [Doors], providers: [Pricing] })
class ShopModule {}

const modes: Array<[string, boolean, boolean]> = [
  ["inheritAppConfig false", false, false],
  ["inheritAppConfig true", true, false],
  ["true, guard checks getType()", true, true],
];
for (const [label, inherit, checksType] of modes) {
  seen.length = 0;
  cause = "";
  const app = await NestFactory.create(ShopModule, { logger: false });
  app.useGlobalGuards(new BearerGuard(checksType));
  app.useGlobalFilters(new TypeErrorFilter());
  const micro = app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.TCP, options: { host: "127.0.0.1", port: 0 } },
    { inheritAppConfig: inherit },
  );
  await app.startAllMicroservices();
  const tcp = (micro.unwrap<net.Server>().address() as net.AddressInfo).port;
  await app.listen(0, "127.0.0.1");
  const http = (app.getHttpServer().address() as net.AddressInfo).port;
  const client = ClientProxyFactory.create({
    transport: Transport.TCP, options: { host: "127.0.0.1", port: tcp },
  });
  try {
    console.log(`-- ${label}`);
    const door = await fetch(`http://127.0.0.1:${http}/quote`);
    show("HTTP, no token", door.status);
    show("message, no token", await firstValueFrom(client.send("quote", { n: 5 })).then(
      (value) => value as unknown, (e: unknown) => ({ failed: e }),
    ));
    show("ran", seen);
    if (cause !== "") show("cause", cause);
  } finally {
    client.close();
    await app.close();
  }
  const open = await new Promise<boolean>((resolve) => {
    const socket = net.connect(tcp, "127.0.0.1");
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
  show("after close()", open ? "still open" : "refused");
}
