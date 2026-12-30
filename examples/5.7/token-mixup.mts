// file: examples/5.7/token-mixup.mts
// ORDER_REPOSITORY is what the feature injects; ORDER_ADAPTER is what a decorator over
// it (Section 5.7.8) wraps. An adapter that asks for the outer token where it needs
// nothing (or a handle of its own) makes the wrapper wait for itself.
import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ORDER_ADAPTER, ORDER_REPOSITORY } from "./data-module.mts";
import type { OrderRepository } from "./order-repository.mts";
import { createMemoryAdapter } from "./three-adapters.mts";

const quiet = { logger: false, abortOnError: false } as const;
const wrap = (inner: OrderRepository): OrderRepository => ({ ...inner });
const adapter = (_unused?: unknown): OrderRepository => createMemoryAdapter();

for (const adapterAsks of [undefined, ORDER_REPOSITORY]) {
  const label = adapterAsks?.description ?? "nothing";
  const asks = adapterAsks === undefined ? [] : [adapterAsks];
  @Module({
    providers: [
      { provide: ORDER_ADAPTER, inject: asks, useFactory: adapter },
      { provide: ORDER_REPOSITORY, inject: [ORDER_ADAPTER], useFactory: wrap },
    ],
  })
  class AppModule {}
  try {
    await NestFactory.createApplicationContext(AppModule, quiet);
    console.log(`adapter asks ${label}: boots`);
  } catch (error) {
    console.log(`adapter asks ${label}:`);
    console.log(`  ${(error as Error).name}: ${(error as Error).message.split("\n")[0]}`);
  }
}
