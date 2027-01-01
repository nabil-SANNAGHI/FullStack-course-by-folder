// file: acme-orders/api-nest/test/binding.test.mts
// Guards on the controller's metadata, not on a request. A parameter with a `schema`
// and no pipe validates nothing (Section 5.4.7) unless a global APP_PIPE is bound
// (Section 5.5.10), and a route declared after `:ref` never answers (Section 5.4.2);
// both fail silently at run time, so a test reads them.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Body, Controller, Get, Post } from "@nestjs/common";
import {
  METHOD_METADATA, PATH_METADATA, ROUTE_ARGS_METADATA,
} from "@nestjs/common/constants";
import { APP_PIPE } from "@nestjs/core";
import { OrdersController } from "../src/orders/orders.controller.mts";
import { orderBody } from "../src/orders/orders.dto.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";

type Controllers = new (...args: never[]) => object;
interface Arg { readonly pipes: readonly unknown[]; readonly schema?: unknown }

const handlers = (controller: Controllers): string[] =>
  Object.getOwnPropertyNames(controller.prototype).filter((n) => n !== "constructor");

// The parameters that name a schema and carry no pipe.
function unbound(controller: Controllers): string[] {
  return handlers(controller).flatMap((name) => {
    const args = (Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) ?? {}) as
      Record<string, Arg>;
    return Object.entries(args)
      .filter(([, arg]) => arg.schema !== undefined && arg.pipes.length === 0)
      .map(([key]) => `${name} ${key}`);
  });
}

// The routes declared after a `:param` route of the same HTTP method with a fixed path.
function shadowed(controller: Controllers): string[] {
  const seen = new Map<number, string>();
  const found: string[] = [];
  for (const name of handlers(controller)) {
    const handler = (controller.prototype as Record<string, object>)[name] as object;
    const method = Reflect.getMetadata(METHOD_METADATA, handler) as number;
    const path = Reflect.getMetadata(PATH_METADATA, handler) as string;
    const earlier = seen.get(method);
    if (path.startsWith(":")) seen.set(method, earlier ?? name);
    else if (earlier !== undefined && path !== "/") {
      found.push(`${name} after ${earlier}`);
    }
  }
  return found;
}

@Controller("unbound")
class Unbound {
  @Post()
  create(@Body({ schema: orderBody }) body: unknown): unknown {
    return body;
  }
}

@Controller("shadowed")
class Shadowed {
  @Get(":ref")
  one(): unknown {
    return {};
  }

  @Get("export")
  all(): unknown {
    return [];
  }
}

// A schema is enforced by a pipe on the parameter or by a global APP_PIPE.
const hasGlobalPipe = (module: object): boolean =>
  (Reflect.getMetadata("providers", module) as { provide?: unknown }[])
    .some((provider) => provider.provide === APP_PIPE);

test("every parameter with a schema is covered by a pipe", () => {
  assert.ok(unbound(OrdersController).length === 0 || hasGlobalPipe(PipelineModule));
  assert.deepEqual(unbound(Unbound), ["create 3:0"]); // the guard sees a bad one
});

test("the build kept the controller's constructor metadata", () => {
  const types: unknown = Reflect.getMetadata("design:paramtypes", OrdersController);
  assert.deepEqual(types, [OrdersService]);
});

test("no fixed route is declared after a :param route", () => {
  assert.deepEqual(shadowed(OrdersController), []);
  assert.deepEqual(shadowed(Shadowed), ["all after one"]);
});
