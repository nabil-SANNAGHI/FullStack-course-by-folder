// file: acme-orders/api-nest/test/transaction.test.mts
// The unit of work without HTTP: what is kept, what is stored when, and what an ended
// unit refuses.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { createMemoryAdapter } from "../src/data/memory-adapter.mts";
import type { OrderRepository } from "../src/data/order-repository.mts";
import {
  CurrentUnit, TransactionManager, UnitRepository,
} from "../src/data/transaction.mts";
import { order } from "./helpers.mts";

const limit = { timeout: 30_000 };

// A memory adapter that records the size of every putAll: the commits, counted.
function build() {
  const calls: number[] = [];
  const memory = createMemoryAdapter({ tenant: () => "t-a" });
  const adapter: OrderRepository = {
    ...memory,
    putAll: (orders: readonly SupplierOrder[]) => {
      calls.push(orders.length);
      return memory.putAll(orders);
    },
  };
  const current = new CurrentUnit();
  const repository = new UnitRepository(adapter, current);
  const manager = new TransactionManager(adapter, current);
  return { adapter, calls, repository, manager };
}

function gate(): { wait: Promise<void>; open: () => void } {
  let open: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => { open = resolve; });
  return { wait, open };
}

test("inside a unit a write waits: the adapter sees it at the end, the unit at once",
  limit, async () => {
    const { adapter, repository, manager } = build();
    await manager.run(async () => {
      await repository.put(order("A"));
      assert.equal((await repository.get("A"))?.ref, "A"); // read your own write
      assert.equal(await adapter.get("A"), undefined); // not stored yet
    });
    assert.equal((await adapter.get("A"))?.ref, "A");
  });

test("a unit that fails stores nothing, and the error reaches the caller", limit,
  async () => {
    const { adapter, calls, repository, manager } = build();
    await assert.rejects(manager.run(async () => {
      await repository.put(order("A"));
      throw new Error("boom");
    }), /boom/);
    assert.equal(await adapter.get("A"), undefined);
    assert.deepEqual(calls, []); // the adapter was never asked to store
  });

test("a nested run joins the outer unit: one commit of every write", limit, async () => {
  const { calls, repository, manager } = build();
  await manager.run(async () => {
    await repository.put(order("A"));
    await manager.run(() => repository.put(order("B")));
    await repository.put(order("A")); // the same ref twice is one write
  });
  assert.deepEqual(calls, [2]);
});

test("a write outside a unit goes straight through", limit, async () => {
  const { adapter, calls, repository } = build();
  await repository.put(order("A"));
  assert.deepEqual(calls, [1]);
  assert.equal((await adapter.get("A"))?.ref, "A");
});

test("a handler that outlives its unit has its late write refused, not stored", limit,
  async () => {
    const { adapter, repository, manager } = build();
    const ended = gate();
    let late: Promise<unknown> = Promise.resolve();
    await manager.run(async () => {
      // not awaited: it carries the unit's context past the end of the unit
      late = (async () => {
        await ended.wait;
        await repository.put(order("LATE"));
      })().catch((error: unknown) => error);
    });
    ended.open();
    assert.equal(((await late) as Error).name, "UnitEndedError");
    assert.equal(await adapter.get("LATE"), undefined);
  });

test("two units open at once do not see each other's uncommitted writes", limit,
  async () => {
    const { adapter, repository, manager } = build();
    const [oneWrote, twoWrote] = [gate(), gate()];
    const seen: (SupplierOrder | undefined)[] = [];
    const one = manager.run(async () => {
      await repository.put(order("ONE"));
      oneWrote.open();
      await twoWrote.wait;
      seen.push(await repository.get("TWO"));
    });
    const two = manager.run(async () => {
      await oneWrote.wait;
      await repository.put(order("TWO"));
      twoWrote.open();
      seen.push(await repository.get("ONE"));
    });
    await Promise.all([one, two]);
    assert.deepEqual(seen, [undefined, undefined]);
    assert.deepEqual([(await adapter.get("ONE"))?.ref, (await adapter.get("TWO"))?.ref],
      ["ONE", "TWO"]);
  });

test("a write that arrives while the commit runs is refused, not lost", limit,
  async () => {
    const memory = createMemoryAdapter({ tenant: () => "t-a" });
    const [started, finish] = [gate(), gate()];
    const adapter: OrderRepository = {
      ...memory,
      putAll: async (orders: readonly SupplierOrder[]) => {
        started.open();
        await finish.wait; // the commit is running
        return memory.putAll(orders);
      },
    };
    const current = new CurrentUnit();
    const repository = new UnitRepository(adapter, current);
    let report: (outcome: unknown) => void = () => undefined;
    const late = new Promise<unknown>((resolve) => { report = resolve; });
    const run = new TransactionManager(adapter, current).run(async () => {
      await repository.put(order("A"));
      // not awaited: it writes once the commit has started
      void (async () => {
        await started.wait;
        try {
          await repository.put(order("LATE"));
          report("accepted");
        } catch (error) {
          report(error);
        }
      })();
    });
    assert.equal(((await late) as Error).name, "UnitEndedError");
    finish.open();
    await run;
    assert.deepEqual([(await memory.get("A"))?.ref, await memory.get("LATE")],
      ["A", undefined]);
  });

test("a side effect inside a unit runs after the commit, and never after a failure",
  limit, async () => {
    const { calls, repository, manager } = build();
    const seen: string[] = [];
    await manager.run(async () => {
      await repository.put(order("A"));
      manager.afterCommit(() => seen.push(`first: ${calls.length} commit`));
      manager.afterCommit(() => seen.push("second"));
      seen.push("handler done");
    });
    await assert.rejects(manager.run(async () => {
      manager.afterCommit(() => seen.push("must not run"));
      throw new Error("boom");
    }), /boom/);
    manager.afterCommit(() => seen.push("outside a unit: at once"));
    assert.deepEqual(seen,
      ["handler done", "first: 1 commit", "second", "outside a unit: at once"]);
  });
