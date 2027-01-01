// file: examples/5.3/notifier-fails.mts
import "reflect-metadata";
import { Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface Mailer {
  send(to: string): string;
}
const MAILER = Symbol("MAILER");

@Injectable()
class Clock {}

@Injectable()
class Notifier {
  readonly mailer: Mailer;

  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}

@Injectable()
class TokenNotifier {
  readonly mailer: Mailer;

  constructor(@Inject(MAILER) mailer: Mailer) {
    this.mailer = mailer;
  }
}

class Billing {
  readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }
}

@Module({ providers: [Notifier] })
class ByInterface {}

@Module({
  providers: [
    { provide: MAILER, useValue: { send: (to: string) => `sent to ${to}` } },
    TokenNotifier,
  ],
})
class ByToken {}

@Module({ providers: [Clock, Billing] })
class NoDecorator {}

async function boot(label: string, module: new () => unknown): Promise<void> {
  try {
    const app = await NestFactory.create(module, {
      logger: false,
      abortOnError: false,
    });
    try {
      await app.init();
      console.log(`${label}: boots`);
      if (module === ByToken) {
        console.log("mailer:", app.get(TokenNotifier).mailer.send("ana"));
      }
      if (module === NoDecorator) {
        console.log("clock:", String(app.get(Billing).clock));
      }
    } finally {
      await app.close();
    }
  } catch (error) {
    const lines = (error as Error).message.split("\n");
    const [sentence, rest] = (lines[0] ?? "").split(" Please");
    console.log(`${label}: ${sentence}`);
    console.log(`  Please${rest}`);
    for (const line of lines) {
      if (!line.includes("commonly")) continue;
      const [first, second] = line.trim().split(" instead");
      console.log(`  ${first}`);
      console.log(`    instead${second}`);
    }
  }
}

const types = Reflect.getMetadata("design:paramtypes", Notifier) as { name: string }[];
console.log("Notifier paramtypes:", JSON.stringify(types.map((type) => type.name)));
await boot("interface", ByInterface);
await boot("@Inject(MAILER)", ByToken);
await boot("no @Injectable", NoDecorator);
