// file: examples/5.4/leak.mts
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

interface StoredUser { id: string; name: string; passwordHash: string }
const stored: StoredUser = { id: "u1", name: "Ana", passwordHash: "x9f-not-real" };

@Controller("users")
class Users {
  // The persisted shape (Section 5.4.6) goes out as it is.
  @Get("leak") leak(): StoredUser {
    return stored;
  }
  // The fix without a framework: map to the wire shape by hand.
  @Get("mapped") mapped(): { id: string; name: string } {
    return { id: stored.id, name: stored.name };
  }
}

@Module({ controllers: [Users] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["leak", "mapped"]) {
    const res = await fetch(`http://127.0.0.1:${port}/users/${path}`);
    console.log(`${path.padEnd(6)} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
