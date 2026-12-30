// file: examples/5.5/order.mts
import { Controller, Get, Module, Query, UseFilters, UseGuards, UseInterceptors,
  UsePipes } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { filter, guard, interceptor, pipe } from "./order-elements.mts";
import { flush, trace } from "./record.mts";

// Decorators are written pipes first and guards last, on purpose.
@UsePipes(pipe("pipe:controller"))
@UseFilters(filter("filter:controller"))
@UseInterceptors(interceptor("interceptor:controller"))
@UseGuards(guard("guard:controller", "x-deny"))
@Controller("t")
class Cut {
  @Get()
  @UsePipes(pipe("pipe:method"))
  @UseFilters(filter("filter:method"))
  @UseInterceptors(interceptor("interceptor:method"))
  @UseGuards(guard("guard:method"))
  one(@Query("q", pipe("pipe:parameter")) q: string): string {
    trace("handler");
    if (q === "boom") throw new Error("boom");
    return q;
  }
}

@Module({
  controllers: [Cut],
  providers: [{ provide: APP_GUARD, useValue: guard("guard:APP_GUARD") }],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
app.use((_req: unknown, _res: unknown, next: () => void) => {
  trace("middleware");
  next();
});
app.useGlobalGuards(guard("guard:global"));
app.useGlobalInterceptors(interceptor("interceptor:global"));
app.useGlobalPipes(pipe("pipe:global"));
app.useGlobalFilters(filter("filter:global"));
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const calls: [string, Record<string, string>][] = [
    ["/t?q=1", {}],
    ["/t?q=boom", {}],
    ["/t?q=1", { "x-deny": "1" }],
    ["/nowhere", {}],
  ];
  for (const [path, headers] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      headers,
      signal: AbortSignal.timeout(2000),
    });
    const label = "x-deny" in headers ? `${path} (x-deny)` : path;
    flush(`GET ${label} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
