// file: examples/5.3/hello-explicit.mts
import { Controller, Get, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Injectable()
class GreetingService {
  greet(name: string): string {
    return `hello ${name}`;
  }
}

@Controller("hello")
class HelloController {
  private readonly greeting: GreetingService;

  constructor(@Inject(GreetingService) greeting: GreetingService) {
    this.greeting = greeting;
  }

  @Get()
  hello(): string {
    return this.greeting.greet("nest");
  }
}

@Module({ controllers: [HelloController], providers: [GreetingService] })
class AppModule {}

const app = await NestFactory.create(AppModule, {
  logger: ["error"],
  abortOnError: false,
});
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/hello`);
  console.log(res.status, await res.text());
} finally {
  await app.close();
}
