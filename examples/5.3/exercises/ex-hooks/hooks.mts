// file: examples/5.3/exercises/ex-hooks/hooks.mts
// Exercise: which hooks run when onModuleInit fails (Section 5.3.9; the run of
// failing-init.mts in examples/5.3 is the oracle you compare with).
import { Injectable } from "@nestjs/common";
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

// Write: with the testing module (providers Good and Bad), set plan.fail to `fail`,
// call init(), note whether it rejected and which hooks ran (sorted, then clear `ran`),
// call close(), and note which hooks ran. Never let init()'s rejection escape.
export async function observe(fail: boolean): Promise<Seen> {
  void [fail];
  return { rejected: false, init: [], close: [] };
}
