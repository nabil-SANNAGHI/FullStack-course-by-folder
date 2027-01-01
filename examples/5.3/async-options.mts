// file: examples/5.3/async-options.mts
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface StoreOptions {
  readonly dir: string;
}

const STORE_OPTIONS = Symbol("STORE_OPTIONS");

@Injectable()
class Settings {
  readonly dir = "/var/orders";
}

@Module({ providers: [Settings], exports: [Settings] })
class SettingsModule {}

@Injectable()
class StoreService {
  readonly options: StoreOptions;

  constructor(@Inject(STORE_OPTIONS) options: StoreOptions) {
    this.options = options;
  }
}

interface AsyncOptions {
  readonly imports?: DynamicModule["imports"];
  readonly inject?: readonly (new () => unknown)[];
  readonly useFactory: (...deps: never[]) => StoreOptions | Promise<StoreOptions>;
}

@Module({})
class StoreModule {
  static forRootAsync(options: AsyncOptions): DynamicModule {
    return {
      module: StoreModule,
      imports: options.imports ?? [],
      providers: [
        {
          provide: STORE_OPTIONS,
          useFactory: options.useFactory,
          inject: [...(options.inject ?? [])],
        },
        StoreService,
      ],
      exports: [StoreService],
    };
  }
}

@Module({
  imports: [
    StoreModule.forRootAsync({
      imports: [SettingsModule],
      inject: [Settings],
      useFactory: async (settings: Settings) => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return { dir: settings.dir };
      },
    }),
  ],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  console.log("store dir:", app.get(StoreService, { strict: false }).options.dir);
} finally {
  await app.close();
}
