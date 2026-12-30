// file: examples/5.4/serializer.mts
import { Controller, Get, Module, SerializeOptions,
  StandardSchemaSerializerInterceptor, UseInterceptors } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

interface StoredUser { id: string; name: string; passwordHash: string }
const stored: StoredUser = { id: "u1", name: "Ana", passwordHash: "x9f-not-real" };
// The output contract: an allow-list. Zod objects drop keys they do not name.
const publicUser = z.object({ id: z.string(), name: z.string() });

@Controller("users")
@UseInterceptors(StandardSchemaSerializerInterceptor)
class Users {
  @Get("one") @SerializeOptions({ schema: publicUser })
  one(): StoredUser {
    return stored;
  }
  @Get("list") @SerializeOptions({ schema: publicUser })
  list(): StoredUser[] {
    return [stored, { ...stored, id: "u2" }];
  }
  @Get("broken") @SerializeOptions({ schema: publicUser })
  broken(): unknown {
    return { id: 7, name: "Ana" };
  }
}

@Module({ controllers: [Users] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["one", "list", "broken"]) {
    const res = await fetch(`http://127.0.0.1:${port}/users/${path}`);
    console.log(`${path.padEnd(6)} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
