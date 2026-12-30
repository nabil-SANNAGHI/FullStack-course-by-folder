// file: examples/5.3/feature-module.mts
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

let built = 0;

@Injectable()
class Prices {
  constructor() {
    built += 1;
  }

  quote(ref: string): number {
    return ref === "A-1" ? 42 : 0;
  }
}

@Module({ providers: [Prices], exports: [Prices] })
class PricesModule {}

@Injectable()
class OrdersService {
  private readonly prices: Prices;

  constructor(prices: Prices) {
    this.prices = prices;
  }

  total(ref: string, qty: number): number {
    return this.prices.quote(ref) * qty;
  }
}

@Controller("orders")
class OrdersController {
  private readonly orders: OrdersService;

  constructor(orders: OrdersService) {
    this.orders = orders;
  }

  @Get("total")
  total(): string {
    return `total ${this.orders.total("A-1", 2)}`;
  }
}

@Module({
  imports: [PricesModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
class OrdersModule {}

@Module({ imports: [PricesModule, OrdersModule] })
class AppModule {}

const app = await NestFactory.create(AppModule, {
  logger: false,
  abortOnError: false,
});
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/orders/total`);
  console.log(res.status, await res.text());
  console.log("Prices built:", built);
} finally {
  await app.close();
}
