// file: examples/5.4/dto-comparison/dto-comparison.mts
// The order of POST /orders twice (Section 5.4.12): a Zod schema behind the built-in
// StandardSchemaValidationPipe (the lab's choice, Section 5.4.7) and a class-validator
// DTO behind ValidationPipe with whitelist and transform (Section 5.4.8). Four bodies go
// to both routes; each answer prints its status, its messages and what the handler got.
// The schema repeats the rules of acme-orders' supplierOrderSchema; it is not imported,
// because an example outside acme-orders compiles only its own folder.
import {
  Body, Controller, Module, Post, StandardSchemaValidationPipe, ValidationPipe,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Type } from "class-transformer";
import {
  IsArray, IsInt, IsString, Length, Matches, Min, ValidateNested,
} from "class-validator";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const lineSchema = z.object({
  sku: z.string().min(1),
  quantity: z.int().positive(),
  unitPrice: z.string().regex(/^-?\d+(\.\d+)?$/),
});
const orderSchema = z.object({
  ref: z.string().min(1),
  tenantId: z.string().min(1),
  currency: z.string().regex(/^[A-Z]{3}$/),
  lines: z.array(lineSchema),
});

class LineDto {
  @IsString() @Length(1, 100) sku!: string;
  @IsInt() @Min(1) quantity!: number;
  @Matches(/^-?\d+(\.\d+)?$/) unitPrice!: string;
}

class OrderDto {
  @IsString() @Length(1, 100) ref!: string;
  @IsString() @Length(1, 100) tenantId!: string;
  @Matches(/^[A-Z]{3}$/) currency!: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => LineDto) lines!: LineDto[];
}

const got = (body: object): unknown => ({
  keys: Object.keys(body),
  instance: body instanceof OrderDto,
});

@Controller("orders")
class Orders {
  @Post("schema")
  schema(
    @Body({ schema: orderSchema, pipes: [new StandardSchemaValidationPipe()] })
    body: z.output<typeof orderSchema>,
  ): unknown {
    return got(body);
  }

  @Post("class")
  dto(
    @Body(new ValidationPipe({ whitelist: true, transform: true })) body: OrderDto,
  ): unknown {
    return got(body);
  }
}

@Module({ controllers: [Orders] })
class AppModule {}

const line = { sku: "MUG", quantity: 1, unitPrice: "9.50" };
const order = { ref: "PO-1", tenantId: "t1", currency: "EUR", lines: [line] };
const bodies: [string, unknown][] = [
  ["empty object", {}],
  ["ref is a number", { ...order, ref: 1 }],
  ["bad line", { ...order, lines: [{ ...line, quantity: 0, sku: "" }] }],
  ["extra key", { ...order, role: "admin" }],
];

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const [label, body] of bodies) {
    console.log(`== ${label}`);
    for (const route of ["schema", "class"]) {
      const res = await fetch(`http://127.0.0.1:${port}/orders/${route}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { message?: unknown };
      const said = res.status === 400 ? json.message : json;
      const shown = Array.isArray(said)
        ? said.map((m) => `\n    ${String(m)}`).join("")
        : ` ${JSON.stringify(said)}`;
      console.log(`  ${route.padEnd(6)} ${res.status}${shown}`);
    }
  }
} finally {
  await app.close();
}
