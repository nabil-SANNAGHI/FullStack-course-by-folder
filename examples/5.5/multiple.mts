// file: examples/5.5/multiple.mts
import { Controller, Get, Module } from "@nestjs/common";
import type {
  CallHandler, CanActivate, ExecutionContext, NestInterceptor, Type,
} from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { tap } from "rxjs";

const log: string[] = [];
const guard = (name: string): Type<CanActivate> => {
  class Named implements CanActivate {
    canActivate(): boolean {
      log.push(`guard ${name}`);
      return true;
    }
  }
  return Named;
};
const interceptor = (name: string): Type<NestInterceptor> => {
  class Named implements NestInterceptor {
    intercept(_context: ExecutionContext, next: CallHandler) {
      log.push(`${name} in`);
      return next.handle().pipe(tap(() => log.push(`${name} out`)));
    }
  }
  return Named;
};

@Controller("t")
class T {
  @Get() t(): string { return "t"; }
}
@Module({
  providers: [
    { provide: APP_GUARD, useClass: guard("A") },
    { provide: APP_INTERCEPTOR, useClass: interceptor("A") },
    { provide: APP_GUARD, useClass: guard("B") },
    { provide: APP_INTERCEPTOR, useClass: interceptor("B") },
  ],
})
class One {}
@Module({
  providers: [
    { provide: APP_GUARD, useClass: guard("C") },
    { provide: APP_INTERCEPTOR, useClass: interceptor("C") },
  ],
})
class Two {}

const orders = [["[One, Two]", [One, Two]], ["[Two, One]", [Two, One]]] as const;
for (const [label, imports] of orders) {
  @Module({ imports: [...imports], controllers: [T] })
  class Root {}
  const app = await NestFactory.create(Root, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    log.length = 0;
    await fetch(`http://127.0.0.1:${port}/t`, { signal: AbortSignal.timeout(2000) });
    console.log(`imports ${label}: ${log.join(", ")}`);
  } finally {
    await app.close();
  }
}
