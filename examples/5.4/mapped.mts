// file: examples/5.4/mapped.mts
import { Body, Controller, Module, Post, ValidationPipe } from "@nestjs/common";
import { OmitType, PartialType } from "@nestjs/mapped-types";
import { NestFactory } from "@nestjs/core";
import { IsInt, IsString, Min } from "class-validator";
import type { AddressInfo } from "node:net";

class CreateThing {
  @IsString() name!: string;
  @IsInt() @Min(1) qty!: number;
}
class UpdateThing extends PartialType(CreateThing) {}
class NameOnly extends OmitType(CreateThing, ["qty"] as const) {}
const pipe = new ValidationPipe();

@Controller("things")
class Things {
  @Post("update") u(@Body(pipe) b: UpdateThing): unknown { return { b }; }
  @Post("name") n(@Body(pipe) b: NameOnly): unknown { return { b }; }
}

@Module({ controllers: [Things] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const send = async (label: string, path: string, body: string): Promise<void> => {
    const res = await fetch(`http://127.0.0.1:${port}/things/${path}`, {
      method: "POST", body, headers: { "content-type": "application/json" } });
    const json = await res.json() as { message?: string[] };
    console.log(`${label} -> ${res.status} ${JSON.stringify(json.message ?? json)}`);
  };
  await send("PartialType, name only", "update", '{"name":"x"}');
  await send("PartialType, qty 0    ", "update", '{"qty":0}');
  await send("OmitType, name only   ", "name", '{"name":"x"}');
} finally {
  await app.close();
}
