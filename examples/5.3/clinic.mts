// file: examples/5.3/clinic.mts
import { spawnSync } from "node:child_process";
import { forwardRef, Inject, Injectable, Module, Scope } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Clock } from "./clinic-clock.mts";
import type { Clock as ClockType } from "./clinic-clock.mts";

type Root = new () => unknown;

async function boot(label: string, define: () => Root): Promise<void> {
  try {
    await NestFactory.create(define(), { logger: false, abortOnError: false });
    console.log(`${label}: booted`);
  } catch (error) {
    const text = ((error as Error).message.split("\n")[0] ?? "")
      .replace("Nest can't resolve dependencies of the ", "")
      .replace("(?). Please make sure that the argument ", "needs ")
      .replace(" is available in the", " ->");
    const name = (error as Error).name;
    console.log(`${label}: ${name === "Error" ? "" : `${name}: `}${text}`);
  }
}

if (process.argv[2] === "abort") {
  @Injectable()
  class Needy {
    readonly dep: unknown;
    constructor(@Inject("MISSING") dep: unknown) {
      this.dep = dep;
    }
  }
  @Module({ providers: [Needy] })
  class AppModule {}
  try {
    await NestFactory.create(AppModule, { logger: false });
  } catch {
    console.log("caught");
  }
  process.exit(0);
}

console.log("a. cannot resolve");
interface Mailer {
  send(): void;
}
@Injectable()
class ByInterface {
  readonly mailer: Mailer;
  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}
@Injectable()
class ByType {
  readonly clock: ClockType;
  constructor(clock: ClockType) {
    this.clock = clock;
  }
}
@Injectable()
class ByClass {
  readonly clock: Clock;
  constructor(clock: Clock) {
    this.clock = clock;
  }
}
for (const cls of [ByInterface, ByType, ByClass]) {
  const types = Reflect.getMetadata("design:paramtypes", cls) as { name: string }[];
  console.log(`  ${cls.name} paramtypes:`, types.map((type) => type.name).join());
}
await boot("  interface", () => {
  @Module({ providers: [ByInterface] })
  class AppModule {}
  return AppModule;
});
await boot("  import type", () => {
  @Module({ providers: [Clock, ByType] })
  class AppModule {}
  return AppModule;
});
await boot("  not exported", () => {
  @Module({ providers: [Clock] })
  class ClockModule {}
  @Module({ imports: [ClockModule], providers: [ByClass] })
  class AppModule {}
  return AppModule;
});
await boot("  exported", () => {
  @Module({ providers: [Clock], exports: [Clock] })
  class ClockModule {}
  @Module({ imports: [ClockModule], providers: [ByClass] })
  class AppModule {}
  return AppModule;
});

console.log("b. no @Injectable()");
class Plain {
  readonly clock: Clock;
  constructor(clock: Clock) {
    this.clock = clock;
  }
}
console.log("  paramtypes:", Reflect.getMetadata("design:paramtypes", Plain));
{
  @Module({ providers: [Clock, Plain] })
  class AppModule {}
  const app = await NestFactory.create(AppModule, {
    logger: false, abortOnError: false,
  });
  const plain = app.get(Plain);
  console.log("  clock:", plain.clock);
  try {
    plain.clock.now();
  } catch (error) {
    console.log(`  ${(error as Error).message}`);
  }
  console.log("  get(Clock, { strict: false }):",
    app.get(Clock, { strict: false }).now());
  await app.close();
}

console.log("c. cycle");
await boot("  class-typed", () => {
  @Injectable()
  class Orders {
    readonly invoices: Invoices;
    constructor(invoices: Invoices) {
      this.invoices = invoices;
    }
  }
  @Injectable()
  class Invoices {
    readonly orders: Orders;
    constructor(@Inject(forwardRef(() => Orders)) orders: Orders) {
      this.orders = orders;
    }
  }
  @Module({ providers: [Orders, Invoices] })
  class AppModule {}
  return AppModule;
});

console.log("d. default abortOnError");
const child = spawnSync(process.execPath, [process.argv[1] ?? "", "abort"], {
  encoding: "utf8",
});
console.log(`  child exit ${child.status}; stdout: ${JSON.stringify(child.stdout)}`);

console.log("e. get() of a scoped provider");
@Injectable({ scope: Scope.REQUEST })
class PerRequest {}
@Module({ providers: [PerRequest] })
class ScopedModule {}
const scoped = await NestFactory.create(ScopedModule, {
  logger: false, abortOnError: false,
});
try {
  scoped.get(PerRequest);
} catch (error) {
  const message = (error as Error).message.split(".")[0] ?? "";
  console.log(`  ${(error as Error).name}: ${message}`);
}
await scoped.close();
