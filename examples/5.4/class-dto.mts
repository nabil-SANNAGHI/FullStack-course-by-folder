// file: examples/5.4/class-dto.mts
import { Body, Controller, Get, Logger, Module, Post, Query, ValidationPipe }
  from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Length, Max, Min } from "class-validator";
import type { AddressInfo } from "node:net";

class NewThing {
  @IsString() @Length(1, 40) ref!: string;
  @IsInt() @Min(1) qty!: number;
}
class Page {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

// Nest logs the warning through its static Logger (set before the pipes are built:
// the warning is logged in the constructor); print the first clause only.
Logger.overrideLogger({
  log: () => undefined,
  error: () => undefined,
  warn: (message: unknown) => console.log("WARN", String(message).split(",")[0]),
});

const plain = new ValidationPipe();
const instance = new ValidationPipe({ transform: true });
const strip = new ValidationPipe({ transform: true, whitelist: true });
const forbid = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true });
const forbidOnly = new ValidationPipe({ forbidNonWhitelisted: true });
const describe = (b: NewThing): unknown =>
  ({ instance: b instanceof NewThing, keys: Object.keys(b) });

@Controller("things")
class Things {
  @Post("plain") a(@Body(plain) b: NewThing): unknown { return describe(b); }
  @Post("instance") b(@Body(instance) b: NewThing): unknown { return describe(b); }
  @Post("strip") c(@Body(strip) b: NewThing): unknown { return describe(b); }
  @Post("forbid") d(@Body(forbid) b: NewThing): unknown { return describe(b); }
  @Post("only") e(@Body(forbidOnly) b: NewThing): unknown { return describe(b); }
  @Get() list(@Query(instance) q: Page): unknown {
    return { limit: q.limit, type: typeof q.limit };
  }
}

@Module({ controllers: [Things] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/things`;
  const show = async (label: string, path: string, body?: string): Promise<void> => {
    const res = await fetch(`${base}${path}`, {
      method: body === undefined ? "GET" : "POST", body,
      headers: { "content-type": "application/json" } });
    const json = await res.json() as { message?: string[] };
    const shown = json.message?.map((line) => `\n    ${line}`).join("")
      ?? ` ${JSON.stringify(json)}`;
    console.log(`${label} -> ${res.status}${shown}`);
  };
  const good = '{"ref":"PO-1","qty":2,"extra":"x"}';
  await show("bad body           ", "/plain", '{"ref":"","qty":0}');
  await show("default pipe       ", "/plain", good);
  await show("transform          ", "/instance", good);
  await show("transform+whitelist", "/strip", good);
  await show("forbid+whitelist   ", "/forbid", good);
  await show("forbid only        ", "/only", good);
  await show("query limit=5      ", "?limit=5");
} finally {
  await app.close();
}
