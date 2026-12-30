// file: examples/5.3/dynamic-register.mts
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface StoreOptions {
  readonly dir: string;
}

const STORE_OPTIONS = Symbol("STORE_OPTIONS");
let built = 0;

@Injectable()
class StoreService {
  readonly dir: string;
  readonly id: number;

  constructor(@Inject(STORE_OPTIONS) options: StoreOptions) {
    this.dir = options.dir;
    built += 1;
    this.id = built;
  }
}

@Module({})
class StoreModule {
  static register(options: StoreOptions): DynamicModule {
    return {
      module: StoreModule,
      providers: [{ provide: STORE_OPTIONS, useValue: options }, StoreService],
      exports: [StoreService],
    };
  }
}

@Injectable()
class Billing {
  readonly store: StoreService;

  constructor(store: StoreService) {
    this.store = store;
  }
}

@Injectable()
class Shipping {
  readonly store: StoreService;

  constructor(store: StoreService) {
    this.store = store;
  }
}

function feature(
  billing: DynamicModule,
  shipping: DynamicModule,
): new () => unknown {
  @Module({ imports: [billing], providers: [Billing], exports: [Billing] })
  class BillingModule {}

  @Module({ imports: [shipping], providers: [Shipping], exports: [Shipping] })
  class ShippingModule {}

  @Module({ imports: [BillingModule, ShippingModule] })
  class AppModule {}

  return AppModule;
}

async function run(label: string, root: new () => unknown): Promise<void> {
  built = 0;
  const app = await NestFactory.create(root, { logger: false, abortOnError: false });
  try {
    const a = app.get(Billing).store;
    const b = app.get(Shipping).store;
    console.log(`${label}: ${a.dir}/${b.dir}, built ${built}, same: ${a === b}`);
  } finally {
    await app.close();
  }
}

await run(
  "two folders",
  feature(StoreModule.register({ dir: "a" }), StoreModule.register({ dir: "b" })),
);
await run(
  "equal options",
  feature(StoreModule.register({ dir: "x" }), StoreModule.register({ dir: "x" })),
);
const shared = StoreModule.register({ dir: "x" });
await run("one object", feature(shared, shared));
