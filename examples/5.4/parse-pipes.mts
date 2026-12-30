// file: examples/5.4/parse-pipes.mts
import { Controller, Get, Module, Param, ParseArrayPipe, ParseBoolPipe,
  ParseDatePipe, ParseEnumPipe, ParseFloatPipe, ParseIntPipe, ParseUUIDPipe, Query }
  from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

const STATUS = { open: "open", paid: "paid" } as const;
const ids = new ParseArrayPipe({ items: Number, separator: "," });

@Controller("v")
class Values {
  @Get("int/:n") int(@Param("n", ParseIntPipe) n: number): unknown {
    return { n, type: typeof n };
  }
  @Get("float/:n") float(@Param("n", ParseFloatPipe) n: number): unknown {
    return { n };
  }
  @Get("bool/:b") bool(@Param("b", ParseBoolPipe) b: boolean): unknown {
    return { b };
  }
  @Get("uuid/:u")
  uuid(@Param("u", new ParseUUIDPipe({ version: "4" })) u: string): unknown {
    return { u };
  }
  @Get("enum/:s") status(@Param("s", new ParseEnumPipe(STATUS)) s: string): unknown {
    return { s };
  }
  @Get("date/:d") date(@Param("d", ParseDatePipe) d: Date): unknown {
    return { day: d.toISOString().slice(0, 10) };
  }
  @Get("array") array(@Query("ids", ids) list: number[]): unknown {
    return { list };
  }
  @Get("optional")
  optional(@Query("n", new ParseIntPipe({ optional: true })) n?: number): unknown {
    return { n: n ?? null };
  }
  @Get("code/:n")
  code(@Param("n", new ParseIntPipe({ errorHttpStatusCode: 422 })) n: number): unknown {
    return { n };
  }
}

@Module({ controllers: [Values] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const rows: [string, string][] = [
    ["int 42", "int/42"], ["int 007", "int/007"], ["int 0x10", "int/0x10"],
    ["int 19 digits", "int/9999999999999999999"], ["float abc", "float/abc"],
    ["bool 1", "bool/1"], ["uuid nope", "uuid/nope"], ["enum nope", "enum/nope"],
    ["date nope", "date/nope"], ["date ok", "date/2026-12-30"],
    ["array 1,x", "array?ids=1,x"], ["array 1,2", "array?ids=1,2"],
    ["optional absent", "optional"], ["errorHttpStatusCode", "code/x"],
  ];
  for (const [label, path] of rows) {
    const res = await fetch(`http://127.0.0.1:${port}/v/${path}`);
    const body = await res.json() as { message?: string };
    const shown = body.message ?? JSON.stringify(body);
    console.log(`${label.padEnd(20)} ${res.status} ${shown}`);
  }
} finally {
  await app.close();
}
