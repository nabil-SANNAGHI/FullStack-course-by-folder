// file: examples/5.3/solutions/ex-scopes/scopes.mts
// Solution of examples/5.3/exercises/ex-scopes/scopes.mts.
import { Controller, Get, Injectable, Module, Scope } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

export interface Counts {
  provider: number;
  controller: number;
}

function defineApp(scope: Scope, made: Counts): new () => unknown {
  @Injectable({ scope })
  class Tally {
    constructor() {
      made.provider += 1;
    }
  }
  @Controller("items")
  class ItemsController {
    readonly tally: Tally;
    constructor(tally: Tally) {
      this.tally = tally;
      made.controller += 1;
    }
    @Get()
    list(): string {
      return "items";
    }
  }
  @Module({ controllers: [ItemsController], providers: [Tally] })
  class AppModule {}
  return AppModule;
}

export async function measure(scope: Scope, requests: number): Promise<Counts> {
  const made: Counts = { provider: 0, controller: 0 };
  const app = await NestFactory.create(defineApp(scope, made), {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    for (let i = 0; i < requests; i += 1) {
      await (await fetch(`http://127.0.0.1:${port}/items`)).text();
    }
  } finally {
    await app.close();
  }
  return made;
}
