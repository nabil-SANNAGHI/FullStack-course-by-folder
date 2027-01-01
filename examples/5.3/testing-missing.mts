// file: examples/5.3/testing-missing.mts
import { Inject, Injectable } from "@nestjs/common";
import type { OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { Test } from "@nestjs/testing";

const CLOCK = Symbol("CLOCK");
const UNUSED = Symbol("UNUSED");

@Injectable()
class Orders {
  readonly clock: { now(): number };
  constructor(@Inject(CLOCK) clock: { now(): number }) {
    this.clock = clock;
  }
}

try {
  await Test.createTestingModule({ providers: [Orders] }).compile();
} catch (error) {
  const first = (error as Error).message.split("\n")[0] ?? "";
  console.log("compile:", first
    .replace(" Please", "\n  Please")
    .replace(" at index", "\n  at index"));
}

const moduleRef = await Test.createTestingModule({
  providers: [Orders, { provide: CLOCK, useValue: { now: () => 1 } }],
})
  .overrideProvider(UNUSED)
  .useValue({})
  .compile();
console.log("override of a token nobody provides: compiled, get ->",
  moduleRef.get(Orders).clock.now());
console.log("overrideProvider on the compiled module:",
  typeof (moduleRef as unknown as Record<string, unknown>)["overrideProvider"]);
await moduleRef.close();

const mocked = await Test.createTestingModule({ providers: [Orders] })
  .useMocker((token) => (token === CLOCK ? { now: () => 7 } : undefined))
  .compile();
console.log("useMocker fills the missing CLOCK:", mocked.get(Orders).clock.now());
await mocked.close();

const hooks: string[] = [];
@Injectable()
class Pool implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): void {
    hooks.push("Pool.onModuleInit");
  }
  onModuleDestroy(): void {
    hooks.push("Pool.onModuleDestroy");
  }
}
for (const swap of [false, true]) {
  hooks.length = 0;
  const builder = Test.createTestingModule({ providers: [Pool] });
  const compiled = swap ? builder.overrideProvider(Pool).useValue({}) : builder;
  const ref = await compiled.compile();
  await ref.init();
  await ref.close();
  const seen = hooks.join(", ") || "none";
  console.log(`Pool ${swap ? "overridden" : "real"} -> hooks:`, seen);
}
