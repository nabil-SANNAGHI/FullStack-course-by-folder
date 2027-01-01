// file: examples/5.4/class-serializer.mts
import { ClassSerializerInterceptor, Controller, Get, Module, UseInterceptors }
  from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Exclude } from "class-transformer";
import type { AddressInfo } from "node:net";

class UserEntity {
  id = "u1";
  name = "Ana";
  @Exclude() passwordHash = "x9f-not-real";
}

@Controller("users")
@UseInterceptors(ClassSerializerInterceptor)
class Users {
  @Get("instance") instance(): UserEntity {
    return new UserEntity();
  }
  // What a repository usually returns: a plain object, not a UserEntity.
  @Get("plain") plain(): { id: string; name: string; passwordHash: string } {
    return { id: "u1", name: "Ana", passwordHash: "x9f-not-real" };
  }
}

@Module({ controllers: [Users] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["instance", "plain"]) {
    const res = await fetch(`http://127.0.0.1:${port}/users/${path}`);
    console.log(`${path.padEnd(8)} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
