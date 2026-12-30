// file: examples/5.4/versioning.mts
import { Controller, Get, Module, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller({ path: "orders", version: "1" })
class OrdersV1 {
  @Get() list(): { v: number } {
    return { v: 1 };
  }
}

@Controller({ path: "orders", version: "2" })
class OrdersV2 {
  @Get() list(): { v: number } {
    return { v: 2 };
  }
}

@Module({ controllers: [OrdersV1, OrdersV2] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
app.enableVersioning({ type: VersioningType.URI });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["/v1/orders", "/v2/orders", "/orders"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      signal: AbortSignal.timeout(2000),
    });
    console.log(`GET ${path} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
