// file: examples/5.3/module-ref.mts
import { Injectable, Module } from "@nestjs/common";
import { ModuleRef, NestFactory } from "@nestjs/core";

@Injectable()
class Prices {
  quote(): number {
    return 42;
  }
}

@Module({ providers: [Prices] })
class PricesModule {}

@Injectable()
class Lookup {
  private readonly moduleRef: ModuleRef;

  constructor(moduleRef: ModuleRef) {
    this.moduleRef = moduleRef;
  }

  byDefault(): number {
    return this.moduleRef.get(Prices).quote();
  }

  loose(): number {
    return this.moduleRef.get(Prices, { strict: false }).quote();
  }
}

@Module({ imports: [PricesModule], providers: [Lookup] })
class AppModule {}

function line(label: string, run: () => number): void {
  try {
    console.log(`${label}: ${run()}`);
  } catch (error) {
    const first = (error as Error).message.split("\n")[0] ?? "";
    console.log(`${label}: ${first.replace(" (this", "\n  (this")}`);
  }
}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  const lookup = app.get(Lookup);
  line("moduleRef.get(Prices)", () => lookup.byDefault());
  line("moduleRef.get(Prices, strict false)", () => lookup.loose());
  line("app.get(Prices)", () => app.get(Prices).quote());
  line("app.get(Prices, strict true)", () => app.get(Prices, { strict: true }).quote());
  line("select(PricesModule).get(strict true)", () =>
    app.select(PricesModule).get(Prices, { strict: true }).quote());
} finally {
  await app.close();
}
