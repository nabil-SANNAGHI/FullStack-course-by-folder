// file: acme-orders/api-nest/test/nest-logger.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Inject, Injectable, Logger as NestCallSite, Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { withContext } from "../../server/src/context/request-context.mts";
import { createLogger } from "../../server/src/log/logger.mts";
import type { Fields, Logger } from "../../server/src/log/logger.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { NestLogger, split } from "../src/observability/nest-logger.mts";
import { TOKEN } from "./helpers.mts";
import type { Row } from "./helpers.mts";

const limit = { timeout: 30_000 };
const STACK = "Error: boom\n    at here (file.mts:1:1)";

function make(level: "debug" | "info" = "debug") {
  const rows: Row[] = [];
  const sink = (line: string) => void rows.push(JSON.parse(line) as Row);
  return { rows, adapter: new NestLogger(createLogger({ sink, level })) };
}

test("split reads what Nest passes after the message", limit, () => {
  assert.deepEqual(split([]), { context: undefined, stack: undefined, values: [] });
  assert.deepEqual(split(["Ctx"]), { context: "Ctx", stack: undefined, values: [] });
  assert.deepEqual(split([STACK]), { context: undefined, stack: STACK, values: [] });
  assert.deepEqual(split([STACK, "Ctx"]), { context: "Ctx", stack: STACK, values: [] });
  // a context that merely contains " at " is a context, not a stack
  assert.deepEqual(split(["Look at me"]),
    { context: "Look at me", stack: undefined, values: [] });
  assert.deepEqual(split([{ a: 1 }, "Ctx"]),
    { context: "Ctx", stack: undefined, values: [{ a: 1 }] });
});

test("log is info with its context; the boot narrators are debug", limit, () => {
  const { rows, adapter } = make("debug");
  adapter.log("hello", "Orders");
  adapter.log("Mapped {/orders, POST} route", "RouterExplorer");
  assert.deepEqual(rows.map((r) => [r["level"], r["msg"], r["context"]]), [
    ["info", "hello", "Orders"],
    ["debug", "Mapped {/orders, POST} route", "RouterExplorer"],
  ]);
  assert.ok(rows.every((r) => !("params" in r)), "no params key when there are none");
});

test("at the default level the boot narration is not written", limit, () => {
  const { rows, adapter } = make("info");
  adapter.log("Starting Nest application...", "NestFactory");
  adapter.log("kept", "Orders");
  assert.deepEqual(rows.map((r) => r["msg"]), ["kept"]);
});

test("without a context the fields carry no context key at all", limit, () => {
  const seen: Fields[] = [];
  const stub = { info: (_msg: string, fields: Fields) => void seen.push(fields) };
  new NestLogger(stub as unknown as Logger).log("bare");
  assert.deepEqual(seen, [{}]);
});

test("error keeps the stack and the context apart", limit, () => {
  const { rows, adapter } = make();
  adapter.error("boom", STACK, "Orders");
  assert.equal(rows[0]?.["level"], "error");
  assert.equal(rows[0]?.["stack"], STACK);
  assert.equal(rows[0]?.["context"], "Orders");
});

test("an Error message keeps its own name, message and stack", limit, () => {
  const { rows, adapter } = make();
  adapter.error(new RangeError("too big"), "Hook");
  const err = rows[0]?.["err"] as Record<string, unknown>;
  assert.equal(rows[0]?.["msg"], "too big");
  assert.equal(err["name"], "RangeError");
  assert.equal(typeof err["stack"], "string");
});

test("warn, debug, verbose and fatal have levels; fatal says so", limit, () => {
  const { rows, adapter } = make();
  adapter.warn("w");
  adapter.debug("d");
  adapter.verbose("v");
  adapter.fatal("f");
  assert.deepEqual(rows.map((r) => [r["level"], r["msg"]]),
    [["warn", "w"], ["debug", "d"], ["debug", "v"], ["error", "f"]]);
  assert.equal(rows[3]?.["fatal"], true);
  adapter.fatal("g", STACK, "Ctx");
  assert.equal(rows[4]?.["stack"], STACK);
  assert.equal(rows[4]?.["context"], "Ctx");
  assert.equal(rows[4]?.["fatal"], true);
});

test("a value that is not text is kept, and a secret in it is redacted", limit, () => {
  const { rows, adapter } = make();
  adapter.log({ user: 1 }, "Ctx");
  adapter.log("with params", { password: "hunter2", n: 1 }, "Ctx");
  assert.equal(rows[0]?.["msg"], "(object)");
  assert.deepEqual(rows[0]?.["message"], { user: 1 });
  assert.deepEqual(rows[1]?.["params"], [{ password: "[redacted]", n: 1 }]);
});

test("the request id of the context is on the row", limit, () => {
  const { rows, adapter } = make();
  withContext({ requestId: "r-1", tenantId: "t-acme" },
    () => adapter.log("inside", "Ctx"));
  adapter.log("outside", "Ctx");
  assert.equal(rows[0]?.["requestId"], "r-1");
  assert.equal(rows[1]?.["requestId"], undefined);
});

test("Nest's static Logger reaches the adapter once it is installed", limit, () => {
  const { rows, adapter } = make();
  NestCallSite.overrideLogger(adapter);
  try {
    NestCallSite.log("from the static call", "Static");
    new NestCallSite("Instance").warn("from an instance");
  } finally {
    NestCallSite.overrideLogger(false);
  }
  assert.deepEqual(rows.map((r) => [r["level"], r["msg"], r["context"]]), [
    ["info", "from the static call", "Static"],
    ["warn", "from an instance", "Instance"],
  ]);
});

// A feature that injects the adapter and imports nothing: it works only if CoreModule
// exports NestLogger (the host gets it by `get`, which looks in every module).
@Injectable()
class Feature {
  readonly logger: NestLogger;
  constructor(@Inject(NestLogger) logger: NestLogger) {
    this.logger = logger;
  }
}

@Module({ providers: [Feature] })
class FeatureModule {}

test("CoreModule exports NestLogger to a module that imports nothing", limit,
  async (t) => {
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN } }), FeatureModule],
    }).compile();
    t.after(() => moduleRef.close());
    assert.ok(moduleRef.get(Feature).logger instanceof NestLogger);
  });
