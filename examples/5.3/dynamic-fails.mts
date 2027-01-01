// file: examples/5.3/dynamic-fails.mts
import { ConfigurableModuleBuilder, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface StoreOptions {
  readonly dir: string;
}

const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<StoreOptions>().setClassMethodName("forRoot").build();

@Injectable()
class StoreService {
  readonly options: StoreOptions;

  constructor(@Inject(MODULE_OPTIONS_TOKEN) options: StoreOptions) {
    this.options = options;
  }
}

@Module({ providers: [StoreService], exports: [StoreService] })
class StoreModule extends ConfigurableModuleClass {}

@Module({ imports: [StoreModule] })
class ForgotCall {}

@Module({ imports: [StoreModule.forRoot({ dir: "a" })] })
class Called {}

async function boot(label: string, module: new () => unknown): Promise<void> {
  try {
    const app = await NestFactory.create(module, { logger: false, abortOnError: false });
    await app.close();
    console.log(`${label}: boots`);
  } catch (error) {
    const first = (error as Error).message.split("\n")[0] ?? "";
    const wrapped = first
      .replace(" Please", "\n  Please")
      .replace(" at index", "\n  at index")
      .replace(/\[[0-9a-f]{21}\]/, "[id]");
    console.log(`${label}: ${wrapped}`);
  }
}

await boot("class imported", ForgotCall);
await boot("forRoot called", Called);
