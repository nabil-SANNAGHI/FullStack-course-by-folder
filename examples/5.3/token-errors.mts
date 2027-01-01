// file: examples/5.3/token-errors.mts
import "reflect-metadata";
import { Inject, Injectable, Module, Optional } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

const AUDIT = Symbol("AUDIT");

@Injectable()
class Typo {
  readonly cache: string;

  constructor(@Inject("CHACHE") cache: string) {
    this.cache = cache;
  }
}

@Injectable()
class Forgot {
  readonly audit: object;

  constructor(@Inject(AUDIT) audit: object) {
    this.audit = audit;
  }
}

@Injectable()
class Quiet {
  readonly cache: string | undefined;

  constructor(@Optional() @Inject("CHACHE") cache?: string) {
    this.cache = cache;
  }
}

@Module({ providers: [{ provide: "CACHE", useValue: "warm" }, Typo] })
class TypoModule {}

@Module({ providers: [Forgot] })
class ForgotModule {}

@Module({ providers: [{ provide: "CACHE", useValue: "warm" }, Quiet] })
class QuietModule {}

@Module({
  providers: [
    {
      provide: "DB",
      useFactory: () => {
        throw new Error("DATABASE_URL is not set");
      },
    },
  ],
})
class ThrowingModule {}

async function boot(label: string, module: new () => unknown): Promise<void> {
  try {
    const app = await NestFactory.create(module, { logger: false, abortOnError: false });
    try {
      const quiet = module === QuietModule ? app.get(Quiet).cache : "n/a";
      console.log(`${label}: boots, cache: ${String(quiet)}`);
    } finally {
      await app.close();
    }
  } catch (error) {
    const first = (error as Error).message.split("\n")[0] ?? "";
    const wrapped = first
      .replace(" Please", "\n  Please")
      .replace(" at index", "\n  at index");
    console.log(`${label}: ${wrapped}`);
  }
}

await boot("typo", TypoModule);
await boot("forgot", ForgotModule);
await boot("optional typo", QuietModule);
await boot("throwing", ThrowingModule);
