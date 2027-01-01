// file: examples/5.3/scopes.mts
import { Controller, Get, Injectable, Module, Scope } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

const made = { shared: 0, perRequest: 0, consumer: 0, controller: 0, transient: 0 };

@Injectable()
class Shared {
  constructor() {
    made.shared += 1;
  }
}

@Injectable({ scope: Scope.REQUEST })
class PerRequest {
  constructor() {
    made.perRequest += 1;
  }
}

@Injectable()
class Consumer {
  readonly dep: PerRequest;
  constructor(dep: PerRequest) {
    this.dep = dep;
    made.consumer += 1;
  }
}

@Injectable({ scope: Scope.TRANSIENT })
class Helper {
  constructor() {
    made.transient += 1;
  }
}

@Injectable()
class Billing {
  readonly helper: Helper;
  constructor(helper: Helper) {
    this.helper = helper;
  }
}

@Injectable()
class Shipping {
  readonly helper: Helper;
  constructor(helper: Helper) {
    this.helper = helper;
  }
}

@Controller("plain")
class PlainController {
  constructor(_shared: Shared) {
    made.controller += 1;
  }
  @Get()
  get(): string {
    return "plain";
  }
}

@Controller("scoped")
class ScopedController {
  constructor(_consumer: Consumer) {
    made.controller += 1;
  }
  @Get()
  get(): string {
    return "scoped";
  }
}

type Counts = typeof made;
let watch: (keyof Counts)[] = [];

function show(label: string): void {
  const seen = watch.map((key) => `${key} ${made[key]}`).join(", ");
  console.log(`${label.padEnd(20)} ${seen}`);
}

function reset(...keys: (keyof Counts)[]): void {
  for (const key of Object.keys(made) as (keyof Counts)[]) made[key] = 0;
  watch = keys;
}

async function serve(
  label: string,
  root: new () => unknown,
  path: string,
  keys: (keyof Counts)[],
): Promise<void> {
  reset(...keys);
  const app = await NestFactory.create(root, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  show(`${label}: boot`);
  for (let i = 0; i < 3; i += 1) {
    await (await fetch(`http://127.0.0.1:${port}/${path}`)).text();
  }
  show(`${label}: 3 requests`);
  await app.close();
}

@Module({ controllers: [PlainController], providers: [Shared] })
class DefaultApp {}

@Module({ controllers: [ScopedController], providers: [Consumer, PerRequest] })
class RequestApp {}

@Module({ providers: [Helper, Billing, Shipping] })
class TransientApp {}

await serve("DEFAULT", DefaultApp, "plain", ["shared", "controller"]);
await serve("REQUEST", RequestApp, "scoped", ["perRequest", "consumer", "controller"]);
reset("transient");
const app = await NestFactory.create(TransientApp, {
  logger: false,
  abortOnError: false,
});
show("TRANSIENT: boot");
const same = app.get(Billing).helper === app.get(Shipping).helper;
console.log("consumers share the helper:", same);
await app.close();
