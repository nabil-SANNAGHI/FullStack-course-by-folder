// file: examples/5.3/exercises/ex-scopes/scopes.mts
// Exercise: count constructions per scope (Section 5.3.8).
import { Controller, Get, Injectable, Module, Scope } from "@nestjs/common";

export interface Counts {
  provider: number;
  controller: number;
}

// Given: one provider of the scope you pass, used by one controller; every constructor
// counts itself in `made`.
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

// Write (add the imports of NestFactory and AddressInfo): create the app for `scope`
// (logger false, abortOnError false), listen on port 0 of 127.0.0.1, send `requests`
// requests to GET /items, close the app, return the counts.
// Run it for Scope.REQUEST and Scope.TRANSIENT and read both rows (Section 5.3.8).
export async function measure(scope: Scope, requests: number): Promise<Counts> {
  const made: Counts = { provider: 0, controller: 0 };
  void [defineApp, scope, requests];
  return made;
}
