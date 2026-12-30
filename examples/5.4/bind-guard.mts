// file: examples/5.4/bind-guard.mts
import "reflect-metadata";
import { Body, Controller, Post, Query, StandardSchemaValidationPipe }
  from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import * as z from "zod";

const schema = z.object({ ref: z.string() });
interface Arg { readonly pipes: readonly unknown[]; readonly schema?: unknown }

// The guard test: every parameter that has a schema must also have a pipe.
function unbound(controller: new () => object): string[] {
  const found: string[] = [];
  const methods = Object.getOwnPropertyNames(controller.prototype)
    .filter((name) => name !== "constructor");
  for (const name of methods) {
    const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) as
      Record<string, Arg> | undefined;
    for (const [key, arg] of Object.entries(args ?? {})) {
      const index = key.split(":")[1];
      if (arg.schema !== undefined && arg.pipes.length === 0) {
        found.push(`${controller.name}.${name} parameter ${index}`);
      }
    }
  }
  return found;
}

@Controller("good")
class Good {
  @Post() create(
    @Body({ schema, pipes: [StandardSchemaValidationPipe] }) body: unknown,
  ): unknown { return body; }
}

@Controller("bad")
class Bad {
  @Post() create(@Body({ schema }) body: unknown, @Query() query: unknown): unknown {
    return { body, query };
  }
}

console.log("Good:", JSON.stringify(unbound(Good)));
console.log("Bad: ", JSON.stringify(unbound(Bad)));
