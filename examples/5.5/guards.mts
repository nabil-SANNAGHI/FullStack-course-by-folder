// file: examples/5.5/guards.mts
import {
  Controller, Get, Injectable, Module, Post, SetMetadata, UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { APP_GUARD, NestFactory, Reflector } from "@nestjs/core";
import type { AddressInfo } from "node:net";

interface Principal { id: string; role: "staff" | "shopper" }
interface Req { headers: Record<string, string | undefined>; principal?: Principal }

const STUBS: Record<string, Principal> = {
  "tok-ana": { id: "ana", role: "staff" },
  "tok-bo": { id: "bo", role: "shopper" },
};
const PUBLIC = "isPublic";
const Public = (): MethodDecorator => SetMetadata(PUBLIC, true);

@Injectable()
class StubAuthGuard implements CanActivate {
  private readonly reflector: Reflector;
  constructor(reflector: Reflector) {
    this.reflector = reflector;
  }
  canActivate(context: ExecutionContext): boolean {
    const open = this.reflector.getAllAndOverride<boolean | undefined>(PUBLIC,
      [context.getHandler(), context.getClass()]);
    if (open === true) return true;
    const req = context.switchToHttp().getRequest<Req>();
    const token = req.headers["authorization"]?.replace(/^Bearer /, "");
    const principal = token === undefined ? undefined : STUBS[token];
    if (principal === undefined) {
      throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });
    }
    req.principal = principal;
    return principal.role === "staff" || context.getHandler().name !== "exportAll";
  }
}

@Controller("orders")
class Orders {
  @Get() list(): string { return "list"; }
  @Get("export") exportAll(): string { return "export"; }
  @Post() create(): string { return "created"; }
  @Get("health") @Public() health(): string { return "ok"; }
}
@Controller("reports")
class Reports {
  @Get() all(): string { return "reports"; }
}

@Module({
  controllers: [Orders, Reports],
  providers: [{ provide: APP_GUARD, useClass: StubAuthGuard }],
})
class Guarded {}

class AlwaysFalse implements CanActivate {
  canActivate(): boolean { return false; }
}
@Controller("secure")
@UseGuards(StubAuthGuard)
class Secure {
  @Get() secure(): string { return "secure"; }
}
@Controller("falsy")
@UseGuards(AlwaysFalse)
class Falsy {
  @Get() no(): string { return "unreachable"; }
}
@Controller("forgotten")
class Forgotten {
  @Get() open(): string { return "served to anyone"; }
}
@Module({ controllers: [Secure, Falsy, Forgotten], providers: [StubAuthGuard] })
class OptIn {}

async function show(label: string, module: new () => object, calls: string[][]) {
  const app = await NestFactory.create(module, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  console.log(label);
  try {
    for (const [method, path, token = "", body = ""] of calls) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method,
        headers: { ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(body ? { "content-type": "application/json" } : {}) },
        ...(body ? { body } : {}),
        signal: AbortSignal.timeout(2000),
      });
      const text = await res.text();
      const shown = text.length > 36 ? `${text.slice(0, 36)}...` : text;
      console.log(`  ${method} ${path} ${token || "-"} -> ${res.status} ${shown}`);
    }
  } finally {
    await app.close();
  }
}

await show("global guard, @Public on health", Guarded, [
  ["GET", "/orders/health"], ["GET", "/orders"], ["GET", "/reports"],
  ["GET", "/orders", "tok-bo"], ["GET", "/orders/export", "tok-bo"],
  ["GET", "/orders/export", "tok-ana"], ["GET", "/orders", "tok-nope"],
  ["GET", "/nowhere"], ["POST", "/orders", "", "{"],
]);
await show("@UseGuards on one controller only", OptIn, [
  ["GET", "/secure"], ["GET", "/falsy"], ["GET", "/forgotten"],
]);
