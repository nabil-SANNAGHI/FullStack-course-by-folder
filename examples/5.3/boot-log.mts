// file: examples/5.3/boot-log.mts
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

@Controller("hello")
class HelloController {
  @Get()
  hello(): string {
    return "hi";
  }
}

@Module({ controllers: [HelloController] })
class AppModule {}

const app = await NestFactory.create(AppModule, { abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
} finally {
  await app.close();
}
