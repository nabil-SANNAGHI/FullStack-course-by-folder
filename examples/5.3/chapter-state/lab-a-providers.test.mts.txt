// file: acme-orders/api-nest/test/providers.test.mts
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { ConfigError } from "../../server/src/config.mts";
import type { Logger } from "../../server/src/log/logger.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { configProvider } from "../src/config/config.provider.mts";
import { loggerProvider } from "../src/log/logger.provider.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { CONFIG, LOGGER, ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, order, setEnv, tempDir } from "./helpers.mts";

test("CONFIG fails at compile() and names the variable, never the value", async (t) => {
  const secret = "too-short-secret";
  setEnv(t, { API_TOKEN: secret });
  const build = Test.createTestingModule({ providers: [configProvider()] }).compile();
  await assert.rejects(build, (error) => {
    assert.ok(error instanceof ConfigError);
    assert.deepEqual(error.names, ["API_TOKEN"]);
    assert.ok(!error.message.includes(secret));
    return true;
  });
});

test("LOGGER rows carry app and obey LOG_LEVEL", async (t) => {
  setEnv(t, { API_TOKEN: TOKEN, LOG_LEVEL: "warn" });
  const rows: string[] = [];
  const moduleRef = await Test.createTestingModule({
    providers: [configProvider(), loggerProvider((line) => void rows.push(line))],
  }).compile();
  t.after(() => moduleRef.close());
  const logger = moduleRef.get<Logger>(LOGGER);
  logger.info("dropped");
  logger.warn("kept");
  assert.equal(rows.length, 1);
  assert.deepEqual(JSON.parse(rows[0] ?? ""), {
    time: JSON.parse(rows[0] ?? "").time,
    level: "warn",
    msg: "kept",
    app: "api-nest",
  });
  assert.equal(moduleRef.get<{ LOG_LEVEL: string }>(CONFIG).LOG_LEVEL, "warn");
});

test("the async provider opens the store and close() closes it", async (t) => {
  const dir = await tempDir(t);
  setEnv(t, { API_TOKEN: TOKEN, DATA_DIR: dir });
  const moduleRef = await Test.createTestingModule({ imports: [StoreModule] }).compile();
  const store = moduleRef.get<OrderStore>(ORDER_STORE);
  await store.put(order("PO-1"));
  assert.equal(store.get("PO-1")?.ref, "PO-1");
  await moduleRef.close();
  await assert.rejects(store.put(order("PO-2")), /the order store is closed/);
});

test("a DATA_DIR that is a file makes compile() reject", async (t) => {
  const dir = await tempDir(t);
  const file = path.join(dir, "not-a-folder");
  await writeFile(file, "x");
  setEnv(t, { API_TOKEN: TOKEN, DATA_DIR: file });
  await assert.rejects(Test.createTestingModule({ imports: [StoreModule] }).compile());
});
