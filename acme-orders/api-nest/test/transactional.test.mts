// file: acme-orders/api-nest/test/transactional.test.mts
// @Transactional() and the interceptor, through HTTP: a unit around a handler, dropped
// when the handler fails, and kept outside the timeout so a late write is not stored.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";
import { Controller, Inject, Post } from "@nestjs/common";
import type { OrderRepository } from "../src/data/order-repository.mts";
import { Transactional } from "../src/data/transactional.mts";
import { ORDER_REPOSITORY } from "../src/tokens.mts";
import { startData } from "./data-helpers.mts";
import { order } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };

// The slow handler waits for `release`, then reports what its late write did.
let release: () => void = () => undefined;
let report: (outcome: unknown) => void = () => undefined;

// A class-level mark covers every handler of the class.
@Controller("whole")
@Transactional()
class Whole {
  readonly repository: OrderRepository;

  constructor(@Inject(ORDER_REPOSITORY) repository: OrderRepository) {
    this.repository = repository;
  }

  @Post("fail")
  async fail(): Promise<never> {
    await this.repository.put(order("W"));
    throw new Error("the handler failed after its write");
  }
}

@Controller("units")
class Units {
  readonly repository: OrderRepository;

  constructor(@Inject(ORDER_REPOSITORY) repository: OrderRepository) {
    this.repository = repository;
  }

  @Post("ok")
  @Transactional()
  async ok(): Promise<{ readSelf: boolean }> {
    await this.repository.put(order("A"));
    await this.repository.put(order("B"));
    return { readSelf: (await this.repository.get("B")) !== undefined };
  }

  @Post("fail")
  @Transactional()
  async fail(): Promise<never> {
    await this.repository.put(order("F"));
    throw new Error("the handler failed after its write");
  }

  @Post("plain")
  async plain(): Promise<never> {
    await this.repository.put(order("P"));
    throw new Error("no unit: the write was already made");
  }

  @Post("slow")
  @Transactional()
  async slow(): Promise<void> {
    await this.repository.put(order("S"));
    await new Promise<void>((resolve) => { release = resolve; });
    try {
      await this.repository.put(order("LATE"));
      report("accepted");
    } catch (error) {
      report(error);
    }
  }
}

// A request that is never answered fails the test after 5 s instead of hanging it.
const post = (base: string, name: string) =>
  fetch(`${base}/${name}`, {
    method: "POST", headers: bearer, signal: AbortSignal.timeout(5_000),
  });
const refs = async (base: string): Promise<string[]> => {
  const res = await fetch(`${base}/orders`, { headers: bearer });
  return ((await res.json()) as { items: { ref: string }[] }).items.map((o) => o.ref);
};

test("both writes of a handler are stored when it succeeds", limit, async (t) => {
  const { base } = await startData(t, [Units]);
  const res = await post(base, "units/ok");
  assert.deepEqual([res.status, await res.json()], [201, { readSelf: true }]);
  assert.deepEqual(await refs(base), ["A", "B"]);
});

test("a handler that throws after a write leaves nothing, a plain one leaves its write",
  limit, async (t) => {
    const { base } = await startData(t, [Units, Whole]);
    assert.equal((await post(base, "units/fail")).status, 500);
    assert.equal((await post(base, "whole/fail")).status, 500); // marked on the class
    assert.equal((await post(base, "units/plain")).status, 500);
    assert.deepEqual(await refs(base), ["P"]);
  });

test("a handler that outlives its 503 cannot store its late write", limit, async (t) => {
  t.after(() => release()); // never leave the handler waiting
  const { base } = await startData(t, [Units], { deadlineMs: 50 });
  const outcome = new Promise<unknown>((resolve) => { report = resolve; });
  assert.equal((await post(base, "units/slow")).status, 503);
  release();
  // a wrong implementation stores the write and never rejects: do not wait for ever
  const seen = await Promise.race([outcome, setTimeout(5_000, "no outcome")]);
  assert.equal((seen as Error).name, "UnitEndedError");
  assert.deepEqual(await refs(base), []);
});
