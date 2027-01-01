// file: examples/5.3/injectable-probe.mts
import "reflect-metadata";
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

function marked(target: object): void {
  Reflect.defineMetadata("marked", true, target);
}

@Injectable()
class Clock {
  now(): number {
    return 1000;
  }
}

// A decorator that is not @Injectable(): tsc still emits design:paramtypes.
@marked
class Billing {
  readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }
}

const names = (target: object): string =>
  JSON.stringify(
    (Reflect.getMetadata("design:paramtypes", target) as { name: string }[]).map(
      (type) => type.name,
    ),
  );
console.log("Billing paramtypes:", names(Billing));
console.log("Billing __injectable__:", Reflect.getMetadata("__injectable__", Billing));
console.log("Clock __injectable__:", Reflect.getMetadata("__injectable__", Clock));

@Module({ providers: [Clock, Billing] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.init();
  const shared = app.get(Billing).clock === app.get(Clock);
  console.log("Billing gets the shared Clock:", shared);
} finally {
  await app.close();
}
