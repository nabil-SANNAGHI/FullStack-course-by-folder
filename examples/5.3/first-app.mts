// file: examples/5.3/first-app.mts
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

@Injectable()
class Clock {
  now(): number {
    return 1000;
  }
}

@Injectable()
class Billing {
  private readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }

  stamp(cents: number): string {
    return `${cents} at ${this.clock.now()}`;
  }
}

@Module({ providers: [Clock, Billing] })
class AppModule {}

const app = await NestFactory.create(AppModule, {
  logger: false,
  abortOnError: false,
});
try {
  await app.init();
  const billing = app.get(Billing);
  console.log(billing.stamp(750));
  console.log("same instance:", app.get(Billing) === billing);
} finally {
  await app.close();
}
