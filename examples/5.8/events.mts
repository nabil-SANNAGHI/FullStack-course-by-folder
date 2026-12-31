// file: examples/5.8/events.mts
import "reflect-metadata";
import { AsyncLocalStorage } from "node:async_hooks";
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { EventEmitter2, EventEmitterModule } from "@nestjs/event-emitter";
import { OnEvent } from "@nestjs/event-emitter";

const tenant = new AsyncLocalStorage<string>();
const seen: string[] = [];
const logged: string[] = [];
let finish: () => void = () => {};
const finished = new Promise<void>((resolve) => { finish = resolve; });

@Injectable()
class Listeners {
  @OnEvent("order.stored")
  first(): void { seen.push(`first, tenant ${tenant.getStore()}`); }

  @OnEvent("order.stored")
  async second(): Promise<void> {
    seen.push("second starts");
    await Promise.resolve();
    seen.push(`second ends, tenant ${tenant.getStore()}`);
    finish();
  }

  @OnEvent("order.broken")
  broken(): void { throw new Error("receipt failed"); }

  @OnEvent("order.loud", { suppressErrors: false })
  loud(): void { throw new Error("loud failure"); }

  @OnEvent("order.*")
  wildcard(): void { seen.push("wildcard"); }
}

@Module({ imports: [EventEmitterModule.forRoot()], providers: [Listeners] })
class AppModule {}

const logger = {
  log() {},
  warn() {},
  error: (m: unknown) => { logged.push(String(m)); },
};
const app = await NestFactory.createApplicationContext(AppModule, { logger });
const bus = app.get(EventEmitter2);

const had = tenant.run("acme", () => bus.emit("order.stored", {}));
console.log("emit returned:", had, "| seen at once:", seen);
await finished;
console.log("after the async listener:");
console.log(seen);

console.log("emit(order.broken) returned:", bus.emit("order.broken", {}));
console.log("logged:", logged, "| wildcard calls:", seen.includes("wildcard"));

const unhandled = new Promise<unknown>((resolve) => {
  process.once("unhandledRejection", resolve);
});
console.log("emit(order.loud) returned:", bus.emit("order.loud", {}));
console.log("unhandled rejection:", String(await unhandled));
console.log("emitAsync rejects:", await bus.emitAsync("order.loud", {}).catch(String));

await app.close();
console.log("emit after close:", bus.emit("order.stored", {}));
