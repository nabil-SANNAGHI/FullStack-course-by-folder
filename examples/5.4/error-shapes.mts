// file: examples/5.4/error-shapes.mts
import { Controller, Get, HttpException, HttpStatus, Module, NotFoundException,
  Param, ParseIntPipe, Query, StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const page = z.object({
  limit: z.coerce.number({ error: "limit must be 1 to 100" }).int().min(1).max(100),
});

@Controller("e")
class Failures {
  @Get("schema") schema(@Query({ schema: page, pipes: [StandardSchemaValidationPipe] })
    query: { limit: number }): unknown {
    return query;
  }
  @Get("parse/:n") parse(@Param("n", ParseIntPipe) n: number): unknown {
    return { n };
  }
  @Get("plain") plain(): unknown {
    throw new NotFoundException();
  }
  @Get("coded") coded(): unknown {
    throw new NotFoundException({ error: { code: "NOT_FOUND" } });
  }
  @Get("string") string(): unknown {
    throw new HttpException("plain message", HttpStatus.CONFLICT);
  }
  @Get("error") error(): unknown {
    throw new Error("boom");
  }
}

@Module({ controllers: [Failures] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const rows: [string, string][] = [
    ["schema pipe", "schema?limit=%3Cb%3E"], ["ParseIntPipe", "parse/%3Cb%3E"],
    ["NotFoundException()", "plain"], ["NotFoundException({ error })", "coded"],
    ["HttpException(string)", "string"], ["Error", "error"],
  ];
  for (const [label, path] of rows) {
    const res = await fetch(`http://127.0.0.1:${port}/e/${path}`);
    const text = await res.text();
    const echo = text.includes("<b>") ? "echoes input" : "no echo";
    console.log(`${label} -> ${res.status} (${echo})`);
    // A long body is cut before its second member so the lines stay short.
    const cut = text.replace(/,"(error|statusCode)"/, ',\n  "$1"');
    const shown = text.length > 70 ? cut : text;
    console.log(`  ${shown}`);
  }
} finally {
  await app.close();
}
