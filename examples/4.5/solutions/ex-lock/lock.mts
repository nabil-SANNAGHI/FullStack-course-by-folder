// file: examples/4.5/solutions/ex-lock/lock.mts
// Solution to exercise 5 (Sections 4.5.8 and 4.5.12).
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { openOrderStore } from "../../../../acme-orders/server/src/store/file-store.mts";
import type {
  OrderStore,
  StoreOptions,
} from "../../../../acme-orders/server/src/store/file-store.mts";

export class StoreLockedError extends Error {
  readonly code = "EEXIST";
  constructor(message: string) {
    super(message);
    this.name = "StoreLockedError";
  }
}

function running(pid: number): boolean {
  try {
    process.kill(pid, 0); // signal 0 sends nothing: it only checks the process
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM"; // alive, not ours
  }
}

export async function openLockedStore(
  dir: string,
  options: StoreOptions = {},
): Promise<OrderStore> {
  await mkdir(dir, { recursive: true });
  const lock = path.join(dir, "store.lock");
  try {
    await writeFile(lock, `${process.pid}\n`, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const pid = Number.parseInt(await readFile(lock, "utf8"), 10);
    throw new StoreLockedError(
      running(pid)
        ? `the store ${dir} is in use by pid ${pid}`
        : `stale lock ${lock} from pid ${pid}, which is not running: remove it`,
    );
  }
  try {
    const store = await openOrderStore(dir, options);
    const close = store.close.bind(store);
    store.close = async () => {
      await close();
      await rm(lock, { force: true });
    };
    return store;
  } catch (error) {
    await rm(lock, { force: true });
    throw error;
  }
}
