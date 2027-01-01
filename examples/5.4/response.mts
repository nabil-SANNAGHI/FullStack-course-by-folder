// file: examples/5.4/response.mts
import { Controller, Get, Module, Post, Redirect, Res } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Response } from "express";
import type { AddressInfo } from "node:net";

@Controller("r")
class R {
  @Post("pass") pass(@Res({ passthrough: true }) res: Response): unknown {
    res.location(`/r/${encodeURIComponent("A/B")}`);
    return { ref: "A/B" };
  }
  @Get("own") own(@Res() res: Response): unknown {
    res.status(202).json({ own: true });
    return { ignored: true };
  }
  @Get("forgot") forgot(@Res() _res: Response): unknown {
    return { forgot: true };
  }
  @Get("old") @Redirect("/r/new", 301) old(): void {}
  @Get("dyn") @Redirect("/r/new") dyn(): unknown {
    return { url: "/r/other", statusCode: 307 };
  }
}

@Module({ controllers: [R] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/r`;
  const opts = { redirect: "manual", signal: AbortSignal.timeout(2000) } as const;
  const pass = await fetch(`${base}/pass`, { ...opts, method: "POST" });
  console.log(`passthrough -> ${pass.status} location=${pass.headers.get("location")}`
    + ` ${await pass.text()}`);
  const own = await fetch(`${base}/own`, opts);
  console.log(`own -> ${own.status} ${await own.text()}`);
  try {
    await fetch(`${base}/forgot`, { signal: AbortSignal.timeout(400) });
    console.log("forgot -> answered");
  } catch (error) {
    console.log(`forgot -> no answer in 400 ms: ${(error as Error).name}`);
  }
  for (const path of ["old", "dyn"]) {
    const res = await fetch(`${base}/${path}`, opts);
    console.log(`${path} -> ${res.status} location=${res.headers.get("location")}`);
  }
} finally {
  await app.close();
}
