// file: examples/5.3/abort-default.mts
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface Mailer {
  send(to: string): string;
}

@Injectable()
class Notifier {
  readonly mailer: Mailer;

  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}

@Module({ providers: [Notifier] })
class AppModule {}

process.on("exit", (code) => console.log("exit event, code", code));
try {
  await NestFactory.create(AppModule, { logger: false });
  console.log("created");
} catch {
  console.log("caught");
}
