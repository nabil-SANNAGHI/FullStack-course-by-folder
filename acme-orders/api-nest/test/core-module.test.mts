// file: acme-orders/api-nest/test/core-module.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Inject, Injectable, Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ConfigError } from "../../server/src/config.mts";
import type { Config } from "../../server/src/config.mts";
import type { Logger } from "../../server/src/log/logger.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { CONFIG, LOGGER } from "../src/tokens.mts";
import { TOKEN, rowsLogger } from "./helpers.mts";

// A feature that injects CONFIG and LOGGER and imports nothing.
@Injectable()
class Feature {
  readonly config: Config;
  readonly logger: Logger;
  constructor(@Inject(CONFIG) config: Config, @Inject(LOGGER) logger: Logger) {
    this.config = config;
    this.logger = logger;
  }
}

@Module({ providers: [Feature] })
class FeatureModule {}

test("forRoot validates the environment and never echoes a value", async () => {
  const secret = "too-short-secret";
  const build = Test.createTestingModule({
    imports: [CoreModule.forRoot({ env: { API_TOKEN: secret } })],
  }).compile();
  await assert.rejects(build, (error) => {
    assert.ok(error instanceof ConfigError);
    assert.deepEqual(error.names, ["API_TOKEN"]);
    assert.ok(!error.message.includes(secret));
    return true;
  });
});

test("a module that imports nothing still receives CONFIG and LOGGER", async (t) => {
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN, PORT: "4000" }, logger }),
      FeatureModule],
  }).compile();
  t.after(() => moduleRef.close());
  const feature = moduleRef.get(Feature);
  assert.equal(feature.config.PORT, 4000);
  feature.logger.info("hello");
  assert.deepEqual(rows.map((r) => [r["msg"], r["app"]]), [["hello", "api-nest"]]);
});

test("two apps with two forRoot options hold two loggers", async (t) => {
  const a = rowsLogger();
  const b = rowsLogger();
  const build = (dir: string, logger: Logger) =>
    Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN, DATA_DIR: dir }, logger })],
    }).compile();
  const first = await build("a", a.logger);
  const second = await build("b", b.logger);
  t.after(() => Promise.all([first.close(), second.close()]));
  first.get<Logger>(LOGGER).info("from a");
  assert.deepEqual(a.rows.map((r) => r["msg"]), ["from a"]);
  assert.deepEqual(b.rows, []);
  assert.equal(first.get<Config>(CONFIG).DATA_DIR, "a");
  assert.equal(second.get<Config>(CONFIG).DATA_DIR, "b");
});

test("without a logger option the row goes to stdout at LOG_LEVEL", async (t) => {
  const moduleRef = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN, LOG_LEVEL: "warn" } })],
  }).compile();
  t.after(() => moduleRef.close());
  const written: string[] = [];
  const capture = (text: string, done?: () => void): boolean => {
    written.push(text);
    done?.();
    return true;
  };
  const write = t.mock.method(process.stdout, "write", capture);
  const logger = moduleRef.get<Logger>(LOGGER);
  logger.info("dropped"); // one synchronous step: nothing else writes while patched
  logger.warn("kept");
  write.mock.restore();
  assert.equal(written.length, 1);
  const row = JSON.parse(written[0] ?? "") as Record<string, unknown>;
  assert.deepEqual([row["level"], row["msg"], row["app"]], ["warn", "kept", "api-nest"]);
});
