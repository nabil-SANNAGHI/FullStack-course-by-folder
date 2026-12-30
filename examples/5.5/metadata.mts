// file: examples/5.5/metadata.mts
import {
  applyDecorators, Controller, createParamDecorator, Get, Injectable, Module,
  SetMetadata, UnauthorizedException,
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
const Roles = Reflector.createDecorator<string[]>();
const PUBLIC = "isPublic";
const Public = (): MethodDecorator & ClassDecorator => SetMetadata(PUBLIC, true);
const Staff = (): MethodDecorator & ClassDecorator =>
  applyDecorators(Roles(["staff"]), SetMetadata("audited", true));
const Caller = createParamDecorator((_: undefined, ctx: ExecutionContext) =>
  ctx.switchToHttp().getRequest<Req>().principal?.id);

const seen: string[] = [];
@Injectable()
class RolesGuard implements CanActivate {
  private readonly reflector: Reflector;
  constructor(reflector: Reflector) {
    this.reflector = reflector;
  }
  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    seen.push(`get(handler)=${JSON.stringify(this.reflector.get(Roles, targets[0]!))}`,
      `get(class)=${JSON.stringify(this.reflector.get(Roles, context.getClass()))}`,
      `override=${JSON.stringify(this.reflector.getAllAndOverride(Roles, targets))}`,
      `merge=${JSON.stringify(this.reflector.getAllAndMerge(Roles, targets))}`);
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets) === true) return true;
    const req = context.switchToHttp().getRequest<Req>();
    const token = req.headers["authorization"]?.replace(/^Bearer /, "");
    const principal = token === undefined ? undefined : STUBS[token];
    if (principal === undefined) {
      throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });
    }
    req.principal = principal;
    const roles = this.reflector.getAllAndOverride<string[] | undefined>(Roles, targets);
    return roles === undefined || roles.includes(principal.role);
  }
}

@Controller("shop")
@Roles(["shopper"])
class Shop {
  @Get("both") @Roles(["staff"]) both(): string { return "both"; }
  @Get("class-only") classOnly(): string { return "class-only"; }
}
@Controller("orders")
class Orders {
  @Get("health") @Public() health(): string { return "ok"; }
  @Get("who") who(@Caller() id: string): string { return `caller ${id}`; }
  @Get("export") @Staff() exportAll(): string { return "export"; }
}
@Module({
  controllers: [Shop, Orders],
  providers: [{ provide: APP_GUARD, useClass: RolesGuard }],
})
class Guarded {}

@Controller("bare")
class Bare {
  @Get() @Staff() secret(): string { return "served to anyone"; }
}
@Module({ controllers: [Bare] })
class NoGuard {}

async function show(label: string, module: new () => object, calls: string[][]) {
  const app = await NestFactory.create(module, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  console.log(label);
  try {
    for (const [path = "", token = ""] of calls) {
      seen.length = 0;
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        headers: token ? { authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(2000),
      });
      const text = await res.text();
      const shown = text.length > 36 ? `${text.slice(0, 36)}...` : text;
      console.log(`  ${path} ${token || "-"} -> ${res.status} ${shown}`);
      if (path.startsWith("/shop") || path === "/orders/export") {
        for (const line of seen) console.log(`    ${line}`);
      }
    }
  } finally {
    await app.close();
  }
}

await show("global guard reads Roles and Public", Guarded, [
  ["/shop/both", "tok-ana"], ["/shop/class-only", "tok-ana"],
  ["/orders/health"], ["/orders/who", "tok-bo"], ["/orders/export", "tok-bo"],
  ["/orders/export", "tok-ana"],
]);
await show("@Staff with no guard registered", NoGuard, [["/bare"]]);
