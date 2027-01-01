// file: acme-orders/api-nest/test/lifecycle.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Inject, Injectable, Module } from "@nestjs/common";
import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
  OnApplicationShutdown,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { setTimeout as sleep } from "node:timers/promises";
import type { Logger } from "../../server/src/log/logger.mts";
import { AppModule } from "../src/app.module.mts";
import { LOGGER } from "../src/tokens.mts";
import { TOKEN, memoryStore, rowsLogger } from "./helpers.mts";

const events: string[] = [];
const quiet = { logger: false, abortOnError: false } as const;

// Two providers that note each hook they receive, in two modules.
@Injectable()
class First
  implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy,
    BeforeApplicationShutdown, OnApplicationShutdown
{
  onModuleInit(): void { events.push("init"); }
  onApplicationBootstrap(): void { events.push("bootstrap"); }
  onModuleDestroy(): void { events.push("destroy"); }
  beforeApplicationShutdown(): void { events.push("before"); }
  onApplicationShutdown(): void { events.push("shutdown"); }
}

@Injectable()
class Second extends First {}

@Injectable()
class Broken implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): never {
    events.push("broken init");
    throw new Error("cannot open the resource");
  }
  onModuleDestroy(): void { events.push("broken destroy"); }
}

// Logs after a pause, in the phase before StartupLog's and in the phase after it.
@Injectable()
class Marker implements OnModuleInit, BeforeApplicationShutdown {
  readonly logger: Logger;
  constructor(@Inject(LOGGER) logger: Logger) { this.logger = logger; }
  async onModuleInit(): Promise<void> {
    await sleep(30);
    this.logger.info("marker init");
  }
  async beforeApplicationShutdown(): Promise<void> {
    await sleep(30);
    this.logger.info("marker before shutdown");
  }
}

@Module({ providers: [First] })
class FirstModule {}
@Module({ providers: [Second] })
class SecondModule {}
@Module({ imports: [FirstModule, SecondModule] })
class PairApp {}
@Module({ imports: [FirstModule], providers: [Broken] })
class BrokenApp {}

test("nothing runs at create; StartupLog runs in its phases", async (t) => {
  const { logger, rows } = rowsLogger();
  const env = { API_TOKEN: TOKEN };
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register({ env, logger, store: memoryStore() })],
    providers: [Marker],
  }).compile();
  const app = moduleRef.createNestApplication(quiet);
  let open = true;
  t.after(async () => { if (open) await app.close(); });
  assert.deepEqual(rows, []);
  await app.init();
  assert.deepEqual(rows.map((r) => r["msg"]), ["marker init", "api-nest ready"]);
  open = false;
  await app.close();
  assert.deepEqual(rows.map((r) => [r["msg"], r["signal"]]), [
    ["marker init", undefined],
    ["api-nest ready", undefined],
    ["marker before shutdown", undefined],
    ["api-nest stopped", null],
  ]);
});

test("the phases run in order; the order inside a phase is not asserted", async (t) => {
  events.length = 0;
  const app = await NestFactory.create(PairApp, quiet);
  t.after(() => app.close());
  assert.deepEqual(events, []);
  await app.init();
  await app.close();
  const at = (name: string) =>
    events.flatMap((event, i) => (event === name ? [i] : []));
  assert.deepEqual(["init", "bootstrap", "destroy", "before", "shutdown"]
    .map((name) => at(name).length), [2, 2, 2, 2, 2]);
  const phases = ["init", "bootstrap", "destroy", "before", "shutdown"];
  for (let i = 1; i < phases.length; i++) {
    const earlier = Math.max(...at(phases[i - 1] ?? ""));
    const later = Math.min(...at(phases[i] ?? ""));
    assert.ok(earlier < later, `${phases[i - 1]} before ${phases[i]}`);
  }
});

test("a throwing onModuleInit rejects init(); close() still destroys", async (t) => {
  events.length = 0;
  const app = await NestFactory.create(BrokenApp, quiet);
  t.after(() => app.close());
  await assert.rejects(app.init(), /cannot open the resource/);
  events.length = 0;
  await app.close();
  assert.deepEqual(events.filter((e) => e.endsWith("destroy")).sort(),
    ["broken destroy", "destroy"]);
});
