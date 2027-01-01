// file: examples/5.4/bad-input.mts
import { Body, Controller, Module, Param, Post } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

interface NewOrder {
  qty: number;
}

@Controller("orders")
class Orders {
  @Post(":ref") make(@Param("ref") ref: string, @Body() body: NewOrder): unknown {
    return { ref, qty: body.qty, type: typeof body.qty };
  }
}

@Module({ controllers: [Orders] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const calls: [string, string, string][] = [
    ["wrong type", "/orders/A-1", '{"qty":"many"}'],
    ["bad json  ", "/orders/A-1", "{"],
    ["bad escape", "/orders/%E0%A4%A", "{}"],
  ];
  for (const [label, path, body] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(2000),
    });
    const text = await res.text();
    const shown = res.ok ? text : (JSON.parse(text) as { message: string }).message;
    console.log(`${label} -> ${res.status} ${shown}`);
  }
  const types = Reflect.getMetadata("design:paramtypes", Orders.prototype, "make");
  const names = (types as { name: string }[]).map((t) => t.name);
  console.log(`design:paramtypes of make: ${names.join(", ")}`);
} finally {
  await app.close();
}
