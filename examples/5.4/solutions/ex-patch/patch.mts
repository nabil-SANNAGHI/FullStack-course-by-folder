// file: examples/5.4/solutions/ex-patch/patch.mts
// Solution of examples/5.4/exercises/ex-patch/patch.mts.
import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query,
  StandardSchemaValidationPipe } from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import * as z from "zod";

export const orderBody = z.object({
  ref: z.string().min(1),
  qty: z.int().min(1),
  note: z.string().max(80).optional(),
});

export const coded = (code: string): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
  });

export const patchBody = orderBody.partial();

@Controller("orders")
export class Orders {
  @Patch(":ref")
  patch(
    @Param("ref") ref: string,
    @Body({ schema: patchBody, pipes: [coded("INVALID_PATCH")] }) body: unknown,
  ): unknown {
    return { ref, body };
  }
}

@Controller("unpiped")
export class Unpiped {
  @Post() open(@Body({ schema: orderBody }) body: unknown): unknown {
    return { body };
  }
  @Get() none(): unknown {
    return {};
  }
}

// Given: one piped schema parameter and one without a pipe; and a fully piped method.
@Controller("mixed")
export class Mixed {
  @Patch() mixed(
    @Body({ schema: orderBody, pipes: [coded("INVALID_ORDER")] }) body: unknown,
    @Query({ schema: orderBody }) query: unknown,
  ): unknown {
    return { body, query };
  }
}

@Controller("other")
export class Other {
  @Post() create(
    @Body({ schema: orderBody, pipes: [coded("INVALID_ORDER")] }) body: unknown,
  ): unknown {
    return { body };
  }
}

type Arg = { schema?: unknown; pipes: unknown[] };

export function hasPipes(controller: new () => unknown, method: string): boolean {
  const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, method) as
    Record<string, Arg> | undefined;
  const withSchema = Object.values(args ?? {}).filter((arg) => arg.schema !== undefined);
  return withSchema.length > 0 && withSchema.every((arg) => arg.pipes.length > 0);
}
