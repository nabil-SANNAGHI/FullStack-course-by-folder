// file: examples/5.3/cycle-class.mts
import { forwardRef, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

async function boot(label: string, define: () => new () => unknown): Promise<void> {
  try {
    const root = define();
    await NestFactory.create(root, { logger: false, abortOnError: false });
    console.log(`${label}: Nest booted`);
  } catch (error) {
    console.log(`${label}: ${(error as Error).name}: ${(error as Error).message}`);
  }
}

await boot("class-typed", () => {
  @Injectable()
  class Orders {
    readonly invoices: Invoices;
    constructor(invoices: Invoices) {
      this.invoices = invoices;
    }
  }
  @Injectable()
  class Invoices {
    readonly orders: Orders;
    constructor(orders: Orders) {
      this.orders = orders;
    }
  }
  @Module({ providers: [Orders, Invoices] })
  class AppModule {}
  return AppModule;
});

await boot("class-typed + forwardRef", () => {
  @Injectable()
  class Orders {
    readonly invoices: Invoices;
    constructor(@Inject(forwardRef(() => Invoices)) invoices: Invoices) {
      this.invoices = invoices;
    }
  }
  @Injectable()
  class Invoices {
    readonly orders: Orders;
    constructor(@Inject(forwardRef(() => Orders)) orders: Orders) {
      this.orders = orders;
    }
  }
  @Module({ providers: [Orders, Invoices] })
  class AppModule {}
  return AppModule;
});
