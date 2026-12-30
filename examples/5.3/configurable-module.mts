// file: examples/5.3/configurable-module.mts
import { ConfigurableModuleBuilder, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface StoreOptions {
  readonly dir: string;
}

const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<StoreOptions>()
    .setClassMethodName("forRoot")
    .setExtras({ isGlobal: false }, (definition, extras) => ({
      ...definition,
      global: extras.isGlobal,
    }))
    .build();

@Injectable()
class StoreService {
  readonly options: StoreOptions;

  constructor(@Inject(MODULE_OPTIONS_TOKEN) options: StoreOptions) {
    this.options = options;
  }
}

@Module({ providers: [StoreService], exports: [StoreService] })
class StoreModule extends ConfigurableModuleClass {}

console.log(
  "statics:",
  Object.getOwnPropertyNames(ConfigurableModuleClass)
    .filter((name) => name.startsWith("forRoot"))
    .join(", "),
);
const sync = StoreModule.forRoot({ dir: "sync", isGlobal: true });
console.log("forRoot keys:", Object.keys(sync).join(", "), "| global:", sync.global);

async function boot(label: string, imported: ReturnType<typeof StoreModule.forRoot>) {
  @Module({ imports: [imported] })
  class AppModule {}

  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  try {
    console.log(`${label}:`, app.get(StoreService, { strict: false }).options.dir);
  } finally {
    await app.close();
  }
}

await boot("forRoot", sync);
await boot(
  "forRootAsync",
  StoreModule.forRootAsync({ useFactory: async () => ({ dir: "async" }) }),
);
