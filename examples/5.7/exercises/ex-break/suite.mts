// file: examples/5.7/exercises/ex-break/suite.mts
// Given (Section 5.7.14): five tests of a unit-of-work repository. Each builds a fresh
// fake adapter, a CurrentUnit and a TransactionManager, asks `make` for the repository
// under test, and returns true when the behaviour holds.
import {
  createMemoryAdapter,
} from "../../../../acme-orders/api-nest/src/data/memory-adapter.mts";
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import {
  CurrentUnit, TransactionManager, UnitEndedError,
} from "../../../../acme-orders/api-nest/src/data/transaction.mts";
import { order } from "../../../../acme-orders/api-nest/test/helpers.mts";

export type Make = (adapter: OrderRepository, current: CurrentUnit) => OrderRepository;

function setup(make: Make) {
  const adapter = createMemoryAdapter({ tenant: () => "t-a" });
  const current = new CurrentUnit();
  const manager = new TransactionManager(adapter, current);
  const stored = async (): Promise<string> =>
    (await adapter.list(0, 50)).items.map((e) => e.order.ref).join();
  return { manager, repo: make(adapter, current), stored };
}

export const suite: Record<string, (make: Make) => Promise<boolean>> = {
  "writes wait for the commit": async (make) => {
    const { manager, repo, stored } = setup(make);
    let inside = "?";
    await manager.run(async () => {
      await repo.put(order("A"));
      inside = await stored();
    });
    return inside === "" && (await stored()) === "A";
  },
  "a failed unit stores nothing": async (make) => {
    const { manager, repo, stored } = setup(make);
    await manager.run(async () => {
      await repo.put(order("A"));
      throw new Error("the work failed");
    }).catch(() => undefined);
    return (await stored()) === "";
  },
  "a read inside the unit sees its own writes": async (make) => {
    const { manager, repo } = setup(make);
    return manager.run(async () => {
      await repo.put(order("A"));
      return (await repo.get("A"))?.ref === "A";
    });
  },
  "a write after the unit ended is refused": async (make) => {
    const { manager, repo, stored } = setup(make);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let late: Promise<unknown> = Promise.resolve();
    await manager.run(async () => {
      late = (async () => {
        await gate; // runs after the unit ended, in the context it was started in
        await repo.put(order("LATE"));
      })();
    });
    release();
    const outcome = await late.then(() => "accepted", (error: unknown) => error);
    return outcome instanceof UnitEndedError && (await stored()) === "";
  },
  "outside a unit a write goes straight through": async (make) => {
    const { repo, stored } = setup(make);
    await repo.put(order("A"));
    return (await stored()) === "A";
  },
};
