// file: examples/5.3/solutions/ex-hooks/hooks.mts
// Solution of examples/5.3/exercises/ex-hooks/hooks.mts.
import { Injectable } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { OnModuleDestroy, OnModuleInit } from "@nestjs/common";

export const plan = { fail: true };
export const ran = new Set<string>();

@Injectable()
export class Good implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): void {
    ran.add("Good.onModuleInit");
  }
  onModuleDestroy(): void {
    ran.add("Good.onModuleDestroy");
  }
}

@Injectable()
export class Bad implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): void {
    ran.add("Bad.onModuleInit");
    if (plan.fail) throw new Error("cannot open the resource");
  }
  onModuleDestroy(): void {
    ran.add("Bad.onModuleDestroy");
  }
}

export interface Seen {
  rejected: boolean;
  init: string[];
  close: string[];
}

export async function observe(fail: boolean): Promise<Seen> {
  plan.fail = fail;
  ran.clear();
  const moduleRef = await Test.createTestingModule({ providers: [Good, Bad] }).compile();
  let rejected = false;
  try {
    await moduleRef.init();
  } catch {
    rejected = true;
  }
  const init = [...ran].sort();
  ran.clear();
  await moduleRef.close();
  return { rejected, init, close: [...ran].sort() };
}
