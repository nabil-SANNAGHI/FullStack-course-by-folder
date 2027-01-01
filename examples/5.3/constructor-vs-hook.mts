// file: examples/5.3/constructor-vs-hook.mts
import { Injectable, Module } from "@nestjs/common";
import type { OnModuleInit } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

let release: () => void = () => undefined;
const gate = new Promise<void>((resolve) => {
  release = resolve;
});

class Connection {
  open = false;
  async connect(wait: Promise<void>): Promise<void> {
    await wait;
    this.open = true;
  }
}

@Injectable()
class InConstructor {
  readonly connection = new Connection();
  readonly ready: Promise<void>;
  constructor() {
    this.ready = this.connection.connect(gate);
  }
}

@Injectable()
class InHook implements OnModuleInit {
  readonly connection = new Connection();
  async onModuleInit(): Promise<void> {
    await this.connection.connect(Promise.resolve());
  }
}

@Injectable()
class Reader {
  readonly hookOpenInConstructor: boolean;
  constructor(hook: InHook) {
    this.hookOpenInConstructor = hook.connection.open;
  }
}

@Module({ providers: [InConstructor, InHook, Reader] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.init();
  console.log("init resolved");
  console.log("constructor's connection open:", app.get(InConstructor).connection.open);
  console.log("hook's connection open:", app.get(InHook).connection.open);
  console.log("hook open when Reader was built:", app.get(Reader).hookOpenInConstructor);
  release();
  await app.get(InConstructor).ready;
  const later = app.get(InConstructor).connection.open;
  console.log("constructor's connection open later:", later);
} finally {
  await app.close();
}
