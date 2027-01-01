// file: examples/5.4/body-parser.mts
// What `bodyParser: false` changes (Section 5.4.12). Four Nest apps over Express, each
// with a 1 MiB limit asked for by `useBodyParser("json", ...)`, differ in two things:
// the `bodyParser` option of `create`, and whether `useBodyParser` runs before or after
// `init()`. Each gets a 200 KB JSON body (over Nest's own default of 100 KB, under the
// 1 MiB asked for) and a form-encoded body, and prints what the handler read.
import { Body, Controller, Module, Post } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import express from "express";
import type { AddressInfo } from "node:net";

@Controller("echo")
class Echo {
  @Post()
  echo(@Body() body: unknown): unknown {
    const keys = typeof body === "object" && body !== null ? Object.keys(body) : [];
    return { type: typeof body, keys: keys.length };
  }
}

@Module({ controllers: [Echo] })
class AppModule {}

type Case = [label: string, parser: boolean | undefined, before: boolean, use: boolean];
const cases: Case[] = [
  ["default, no useBodyParser", undefined, true, false],
  ["default + useBodyParser before init", undefined, true, true],
  ["bodyParser false + useBodyParser", false, true, true],
  ["default + useBodyParser after init", undefined, false, true],
];

const big = JSON.stringify({ pad: "x".repeat(200_000) });
for (const [label, parser, before, use] of cases) {
  const options = parser === undefined
    ? { logger: false, abortOnError: false } as const
    : { logger: false, abortOnError: false, bodyParser: parser } as const;
  const app = await NestFactory.create(AppModule, new ExpressAdapter(express()), options);
  if (use && before) app.useBodyParser("json", { limit: 1_048_576 });
  await app.init();
  if (use && !before) app.useBodyParser("json", { limit: 1_048_576 });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const post = async (type: string, body: string): Promise<string> => {
    const res = await fetch(`http://127.0.0.1:${port}/echo`, {
      method: "POST", headers: { "content-type": type }, body });
    const text = await res.text();
    if (res.status !== 201) return String(res.status);
    const { type: kind } = JSON.parse(text) as { type: string };
    return `${res.status} ${kind}`;
  };
  const json = await post("application/json", big);
  const form = await post("application/x-www-form-urlencoded", "a=1&b=2");
  console.log(`${label.padEnd(38)} json ${json.padEnd(10)} form ${form}`);
  await app.close();
}
