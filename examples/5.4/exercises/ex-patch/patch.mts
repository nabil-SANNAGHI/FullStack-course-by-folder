// file: examples/5.4/exercises/ex-patch/patch.mts
// Exercise: a PATCH body schema, a coded pipe and the guard test (Sections 5.4.7, 5.4.9).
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

// 1. A PATCH body: every field of orderBody is optional, unknown keys are dropped.
export const patchBody = orderBody;

// 2. PATCH /orders/:ref validates its body with patchBody and the code INVALID_PATCH.
@Controller("orders")
export class Orders {
  @Patch(":ref")
  patch(@Param("ref") ref: string, @Body() body: unknown): unknown {
    return { ref, body };
  }
}

// Given: a schema and no pipe (Section 5.4.7), the bug the guard test must catch.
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

// 3. The guard test: true when the method has a schema parameter and every schema
//    parameter has a pipe, false otherwise. Read ROUTE_ARGS_METADATA (Section 5.4.13).
export function hasPipes(controller: new () => unknown, method: string): boolean {
  void ROUTE_ARGS_METADATA;
  void controller;
  void method;
  return false;
}
