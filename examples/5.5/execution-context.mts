// file: examples/5.5/execution-context.mts
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { ExecutionContextHost } from "@nestjs/core/helpers/execution-context-host.js";
import type { AddressInfo } from "node:net";

const seen: string[] = [];

@Injectable()
class Inspect implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    seen.push(`getType: ${context.getType()}`);
    seen.push(`getClass().name: ${context.getClass().name}`);
    seen.push(`getHandler().name: ${context.getHandler().name}`);
    seen.push(`getArgs().length: ${context.getArgs().length}`);
    seen.push(`request.method: ${http.getRequest<{ method: string }>().method}`);
    return true;
  }
}

@Controller("orders")
class Orders {
  @Get("export") exportAll(): string { return "ok"; }
}
@Module({
  controllers: [Orders],
  providers: [{ provide: APP_GUARD, useClass: Inspect }],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  await fetch(`http://127.0.0.1:${port}/orders/export`, {
    signal: AbortSignal.timeout(2000),
  });
  console.log(seen.join("\n"));
} finally {
  await app.close();
}

class Handlers { handle(): void {} }
const rpc = new ExecutionContextHost([{ quote: 1 }, "ctx"], Handlers,
  Handlers.prototype.handle);
rpc.setType("rpc");
console.log(`hand-built: getType ${rpc.getType()}, switchToRpc().getData() `
  + JSON.stringify(rpc.switchToRpc().getData()));
