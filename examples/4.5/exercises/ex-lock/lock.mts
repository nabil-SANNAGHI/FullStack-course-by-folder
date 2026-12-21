// file: examples/4.5/exercises/ex-lock/lock.mts
// Exercise 5 (Sections 4.5.8 and 4.5.12): make the order store safe against a second
// process. Create <dir>/store.lock with the flag "wx" holding this pid, and remove it
// in close(). A second open fails with code EEXIST and a message that names the pid;
// when that pid is not running, say "stale" and leave the lock file alone.
import { openOrderStore } from "../../../../acme-orders/server/src/store/file-store.mts";
import type {
  OrderStore,
  StoreOptions,
} from "../../../../acme-orders/server/src/store/file-store.mts";

export async function openLockedStore(
  dir: string,
  options: StoreOptions = {},
): Promise<OrderStore> {
  return openOrderStore(dir, options); // no lock yet
}
