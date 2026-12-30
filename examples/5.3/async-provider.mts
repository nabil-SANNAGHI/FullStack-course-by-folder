// file: examples/5.3/async-provider.mts
import "reflect-metadata";
import { Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

const POOL = Symbol("POOL");
interface Pool {
  opened: boolean;
}

@Injectable()
class Orders {
  readonly pool: Pool;

  constructor(@Inject(POOL) pool: Pool) {
    console.log("2 Orders built, pool opened:", pool.opened);
    this.pool = pool;
  }
}

@Module({
  providers: [
    {
      provide: POOL,
      useFactory: async (): Promise<Pool> => {
        console.log("1 factory starts");
        await new Promise((resolve) => setTimeout(resolve, 5));
        return { opened: true };
      },
    },
    Orders,
  ],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
console.log("3 create resolved, pool opened:", app.get(Orders).pool.opened);
await app.close();
