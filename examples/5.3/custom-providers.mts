// file: examples/5.3/custom-providers.mts
import "reflect-metadata";
import { Inject, Injectable, Module } from "@nestjs/common";
import type { Provider } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface Greeter {
  greet(name: string): string;
}
const GREETER = Symbol("GREETER");
const RATE = Symbol("RATE");
let built = 0;

@Injectable()
class English implements Greeter {
  constructor() {
    built += 1;
  }

  greet(name: string): string {
    return `hello ${name}`;
  }
}

class French implements Greeter {
  greet(name: string): string {
    return `bonjour ${name}`;
  }
}

@Injectable()
class Welcome {
  readonly greeter: Greeter;

  constructor(@Inject(GREETER) greeter: Greeter) {
    this.greeter = greeter;
  }
}

const shout: Greeter = { greet: (name) => `HEY ${name.toUpperCase()}` };
const forms: [string, Provider[]][] = [
  ["useClass", [{ provide: GREETER, useClass: French }]],
  ["useValue", [{ provide: GREETER, useValue: shout }]],
  ["useFactory", [
    { provide: RATE, useValue: 2 },
    {
      provide: GREETER,
      inject: [RATE],
      useFactory: (rate: number): Greeter => ({
        greet: (name) => `hi ${name}${"!".repeat(rate)}`,
      }),
    },
  ]],
  ["useExisting", [English, { provide: GREETER, useExisting: English }]],
];

async function boot(providers: Provider[]) {
  @Module({ providers: [...providers, Welcome] })
  class AppModule {}
  return NestFactory.create(AppModule, { logger: false, abortOnError: false });
}

for (const [label, providers] of forms) {
  const app = await boot(providers);
  try {
    const greeter = app.get(Welcome).greeter;
    console.log(`${label.padEnd(11)}: ${greeter.greet("ana")}`);
  } finally {
    await app.close();
  }
}

built = 0;
const copy = await boot([English, { provide: GREETER, useClass: English }]);
console.log("useClass copy, built:", built, "same:",
  copy.get(GREETER) === copy.get(English));
await copy.close();
built = 0;
const alias = await boot([English, { provide: GREETER, useExisting: English }]);
console.log("useExisting alias, built:", built, "same:",
  alias.get(GREETER) === alias.get(English));
await alias.close();

const [one, two] = [await boot(forms[1]![1]), await boot(forms[1]![1])];
const valueShared = one.get(GREETER) === two.get(GREETER);
console.log("useValue, two apps, same object:", valueShared);
const [three, four] = [await boot(forms[0]![1]), await boot(forms[0]![1])];
console.log("useClass, two apps, same object:",
  three.get(GREETER) === four.get(GREETER));
await Promise.all([one.close(), two.close(), three.close(), four.close()]);
