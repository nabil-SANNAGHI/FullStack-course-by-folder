// file: examples/5.3/encapsulation.mts
import { Global, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

@Injectable()
class Prices {
  quote(): number {
    return 42;
  }
}

@Injectable()
class Checkout {
  readonly prices: Prices;

  constructor(prices: Prices) {
    this.prices = prices;
  }
}

@Module({ providers: [Prices] })
class HiddenPricesModule {}

@Module({ imports: [HiddenPricesModule], providers: [Checkout] })
class HiddenApp {}

@Module({ providers: [Prices], exports: [Prices] })
class PricesModule {}

@Module({ imports: [PricesModule], providers: [Checkout] })
class ExportedApp {}

@Module({ imports: [PricesModule], exports: [PricesModule] })
class ReexportModule {}

@Module({ imports: [ReexportModule], providers: [Checkout] })
class ReexportApp {}

@Injectable()
class Clock {
  now(): number {
    return 1000;
  }
}

@Injectable()
class Ticker {
  readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }
}

@Global()
@Module({ providers: [Clock], exports: [Clock] })
class ClockModule {}

@Module({ providers: [Ticker] })
class TickerModule {}

@Module({ imports: [ClockModule, TickerModule] })
class GlobalApp {}

@Module({ imports: [TickerModule] })
class NoGlobalApp {}

async function boot(label: string, module: new () => unknown): Promise<void> {
  try {
    const app = await NestFactory.create(module, { logger: false, abortOnError: false });
    await app.close();
    console.log(`${label}: boots`);
  } catch (error) {
    const first = (error as Error).message.split("\n")[0] ?? "";
    const wrapped = first
      .replace(" Please", "\n  Please")
      .replace(" at index", "\n  at index");
    console.log(`${label}: ${wrapped}`);
  }
}

await boot("not exported", HiddenApp);
await boot("exported", ExportedApp);
await boot("re-exported", ReexportApp);
await boot("global module", GlobalApp);
await boot("no global module", NoGlobalApp);
