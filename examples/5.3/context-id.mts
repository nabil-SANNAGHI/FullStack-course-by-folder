// file: examples/5.3/context-id.mts
import { Injectable, Module, Scope } from "@nestjs/common";
import { ContextIdFactory, ModuleRef, NestFactory } from "@nestjs/core";

let built = 0;

@Injectable({ scope: Scope.REQUEST })
class PerRequest {
  constructor() {
    built += 1;
  }
}

@Module({ providers: [PerRequest] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  app.get(PerRequest);
} catch (error) {
  console.log("get():", (error as Error).message.split(". ")[0]);
}
const ref = app.get(ModuleRef);
const first = ContextIdFactory.create();
const second = ContextIdFactory.create();
const a = await ref.resolve(PerRequest, first);
const b = await ref.resolve(PerRequest, first);
const c = await ref.resolve(PerRequest, second);
console.log("same id, same instance:", a === b);
console.log("other id, same instance:", a === c);
console.log("resolves 3, built:", built);
await app.close();
