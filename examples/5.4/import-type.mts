// file: examples/5.4/import-type.mts
import "reflect-metadata";
import { Body, Controller, Module, Post, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import type { ThingDto as TypeOnly } from "./thing-dto.mts";
import { ThingDto } from "./thing-dto.mts";

const pipe = new ValidationPipe();

@Controller("things")
class Things {
  @Post("value") a(@Body(pipe) b: ThingDto): unknown { return { b }; }
  @Post("type") t(@Body(pipe) b: TypeOnly): unknown { return { b }; }
}

@Module({ controllers: [Things] })
class AppModule {}

const types = (method: string): string[] =>
  (Reflect.getMetadata("design:paramtypes", Things.prototype, method) as
    { name: string }[]).map((type) => type.name);
console.log("design:paramtypes, value import:", JSON.stringify(types("a")));
console.log("design:paramtypes, type import: ", JSON.stringify(types("t")));

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["value", "type"]) {
    const res = await fetch(`http://127.0.0.1:${port}/things/${path}`, {
      method: "POST", body: '{"name":1,"qty":0}',
      headers: { "content-type": "application/json" } });
    const json = await res.json() as { message?: string[] };
    const shown = JSON.stringify(json.message ?? json);
    console.log(`${path} import -> ${res.status} ${shown}`);
  }
} finally {
  await app.close();
}
