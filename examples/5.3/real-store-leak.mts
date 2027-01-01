// file: examples/5.3/real-store-leak.mts
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Inject, Injectable, Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";

const STORE = Symbol("STORE");
const base = mkdtempSync(join(tmpdir(), "leak-"));
let folder = "";

@Injectable()
class FileStore {
  constructor() {
    mkdirSync(folder, { recursive: true }); // a store that opens its folder when built
  }
}
@Injectable()
class Orders {
  readonly store: unknown;
  constructor(@Inject(STORE) store: unknown) {
    this.store = store;
  }
}
@Module({ providers: [Orders, { provide: STORE, useClass: FileStore }] })
class AppModule {}

test.after(() => rmSync(base, { recursive: true, force: true }));

test("forgot the override: the folder appears", async (t) => {
  folder = join(base, "first");
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  t.after(() => moduleRef.close());
  assert.equal(existsSync(folder), false);
});

test("with the override: no folder", async (t) => {
  folder = join(base, "second");
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(STORE)
    .useValue({})
    .compile();
  t.after(() => moduleRef.close());
  assert.equal(existsSync(folder), false);
});
