// file: examples/5.3/quiz/quiz.mts
// The 5.3.15 quiz: one program, one line of output for each of the nine items.
// Usage (repository root): node scripts/run-nest-example.mjs examples/5.3/quiz/quiz.mts
import "reflect-metadata";
import { Controller, Get, Injectable, Module, Scope } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy, Provider } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

type Root = new () => unknown;
const boot = (root: Root) =>
  NestFactory.create(root, { logger: false, abortOnError: false });
let built = 0;

// 1: the metadata of an interface-typed parameter
interface Mailer {
  send(): void;
}
@Injectable()
class Sender {
  readonly mailer: Mailer;
  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}
const types = Reflect.getMetadata("design:paramtypes", Sender) as unknown[];
console.log("1", (types[0] as { name: string }).name);

// 2: the same instance, or a new one
@Injectable()
class Real {
  constructor() {
    built += 1;
  }
}
const ALIAS = "ALIAS";
const COPY = "COPY";
const forms: Provider[] = [
  Real,
  { provide: ALIAS, useExisting: Real },
  { provide: COPY, useClass: Real },
];
@Module({ providers: forms })
class FormsModule {}
const forms2 = await boot(FormsModule);
const real = forms2.get(Real);
const same = (token: string) => forms2.get(token) === real;
console.log(`2 useExisting ${same(ALIAS)}, useClass ${same(COPY)}`);
await forms2.close();

// 3: a provider the module does not export
@Injectable()
class Hidden {}
@Module({ providers: [Hidden] })
class HiddenModule {}
@Injectable()
class Needs {
  readonly hidden: Hidden;
  constructor(hidden: Hidden) {
    this.hidden = hidden;
  }
}
@Module({ imports: [HiddenModule], providers: [Needs] })
class ClosedApp {}
try {
  await boot(ClosedApp);
  console.log("3 booted");
} catch (error) {
  const first = (error as Error).message.split("\n")[0] ?? "";
  console.log("3", first.replace("Nest can't resolve dependencies of the ", "")
    .replace("(?). Please make sure that the argument ", "needs ")
    .replace(" is available in the", " ->"));
}

// 4: two register calls with equal options
let stores = 0;
@Injectable()
class Store {
  constructor() {
    stores += 1;
  }
}
@Module({})
class StoreModule {
  static register(options: { dir: string }): DynamicModule {
    return {
      module: StoreModule,
      providers: [{ provide: "OPTIONS", useValue: options }, Store],
      exports: [Store],
    };
  }
}
const one = StoreModule.register({ dir: "a" });
@Module({ imports: [one, StoreModule.register({ dir: "a" })] })
class TwoApp {}
await (await boot(TwoApp)).close();
console.log("4", stores);

// 5: a REQUEST provider under a controller, three requests
@Injectable({ scope: Scope.REQUEST })
class PerRequest {
  constructor() {
    built += 1;
  }
}
@Controller("x")
class XController {
  readonly dep: PerRequest;
  constructor(dep: PerRequest) {
    this.dep = dep;
  }
  @Get()
  get(): string {
    return "x";
  }
}
@Module({ controllers: [XController], providers: [PerRequest] })
class RequestApp {}
built = 0;
const web = await boot(RequestApp);
await web.listen(0, "127.0.0.1");
const { port } = web.getHttpServer().address() as AddressInfo;
for (let i = 0; i < 3; i += 1) await (await fetch(`http://127.0.0.1:${port}/x`)).text();
console.log("5", built);
await web.close();

// 6: a TRANSIENT provider with two consumers
let helpers = 0;
@Injectable({ scope: Scope.TRANSIENT })
class Helper {
  constructor() {
    helpers += 1;
  }
}
@Injectable()
class A {
  readonly helper: Helper;
  constructor(helper: Helper) {
    this.helper = helper;
  }
}
@Injectable()
class B {
  readonly helper: Helper;
  constructor(helper: Helper) {
    this.helper = helper;
  }
}
@Module({ providers: [Helper, A, B] })
class TransientApp {}
await (await boot(TransientApp)).close();
console.log("6", helpers);

// 7: a class-typed cycle, where does it fail
try {
  const cyclic = () => {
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
      constructor(orders: Orders) {
        this.orders = orders;
      }
    }
    return Orders;
  };
  cyclic();
  console.log("7 defined");
} catch (error) {
  console.log("7", (error as Error).name);
}

// 8: the first hook of close()
const trail: string[] = [];
@Injectable()
class Hooked implements OnModuleDestroy {
  onModuleDestroy(): void {
    trail.push("onModuleDestroy");
  }
  beforeApplicationShutdown(): void {
    trail.push("beforeApplicationShutdown");
  }
  onApplicationShutdown(): void {
    trail.push("onApplicationShutdown");
  }
}
@Module({ providers: [Hooked] })
class HookedApp {}
const hooked = await boot(HookedApp);
await hooked.close();
console.log("8", trail[0]);

// 9: is the server listening after init()
const idle = await boot(HookedApp);
await idle.init();
console.log("9", idle.getHttpServer().listening);
await idle.close();
