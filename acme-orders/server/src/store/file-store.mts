// file: acme-orders/server/src/store/file-store.mts
// An append-only log of supplier orders, one JSON line per put, the last line for a
// ref wins (Section 4.5.12). The log is the durable copy; a Map is the working copy.
import { createReadStream } from "node:fs";
import { mkdir, open, readdir, rm } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { parseSupplierOrder } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { writeFileAtomic } from "./atomic-write.mts";
import type { AtomicWriteOptions } from "./atomic-write.mts";
import { splitLines } from "./ndjson.mts";

export const LOG_NAME = "orders.ndjson";

export type StoreOptions = Pick<AtomicWriteOptions, "beforeRename">;

export class StoreCorruptionError extends Error {
  readonly line: number;
  constructor(line: number, detail: string) {
    super(`${LOG_NAME} line ${line}: ${detail}`);
    this.name = "StoreCorruptionError";
    this.line = line;
  }
}

export interface OrderStore extends AsyncDisposable {
  readonly size: number; // distinct refs
  readonly logSize: number; // lines in the log, superseded ones included
  readonly repairedTail: boolean; // open dropped a torn last line
  get(ref: string): SupplierOrder | undefined;
  put(order: SupplierOrder): Promise<void>;
  compact(): Promise<void>;
  close(): Promise<void>;
}

function readRow(text: string): SupplierOrder {
  const parsed = parseSupplierOrder(JSON.parse(text));
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}

// True when the last byte is "\n" (or the file is empty): every write finished.
async function endsWithNewline(file: string): Promise<boolean> {
  await using handle = await open(file, "r");
  const { size } = await handle.stat();
  if (size === 0) return true;
  const last = Buffer.alloc(1);
  await handle.read(last, 0, 1, size - 1);
  return last[0] === 0x0a;
}

interface Loaded {
  readonly orders: Map<string, SupplierOrder>;
  readonly kept: string[]; // the raw lines that parsed
  readonly terminated: boolean;
  readonly dropped: boolean; // a bad last line without its newline was left out
}

async function load(file: string): Promise<Loaded> {
  const orders = new Map<string, SupplierOrder>();
  const kept: string[] = [];
  let terminated: boolean;
  try {
    terminated = await endsWithNewline(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { orders, kept, terminated: true, dropped: false };
    }
    throw error;
  }
  let number = 0;
  let bad: string | undefined; // why the latest line failed
  await pipeline(
    createReadStream(file),
    splitLines(),
    async (lines: AsyncIterable<string>) => {
      for await (const text of lines) {
        number++;
        if (bad !== undefined) throw new StoreCorruptionError(number - 1, bad);
        try {
          const order = readRow(text);
          orders.set(order.ref, order);
          kept.push(text);
        } catch (error) {
          bad = error instanceof Error ? error.message : String(error);
        }
      }
    },
  );
  // A bad last line with no newline is a write that never finished; with a newline,
  // or anywhere else, it is damage.
  if (bad !== undefined && terminated) throw new StoreCorruptionError(number, bad);
  return { orders, kept, terminated, dropped: bad !== undefined };
}

export async function openOrderStore(
  dir: string,
  options: StoreOptions = {},
): Promise<OrderStore> {
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, LOG_NAME);
  for (const name of await readdir(dir)) {
    // temporaries an earlier crash left (Section 4.5.5)
    if (name.startsWith(`.${LOG_NAME}.`) && name.endsWith(".tmp")) {
      await rm(path.join(dir, name), { force: true });
    }
  }
  const { orders, kept, terminated, dropped } = await load(file);
  if (!terminated) {
    // repair: the next append must start a line of its own
    await writeFileAtomic(file, kept.map((line) => `${line}\n`).join(""));
  }
  let handle: FileHandle = await open(file, "a");
  let logSize = kept.length;
  let closed = false;

  // Every put and compact waits for the one before it (Section 4.2.7's lost update).
  let chain: Promise<unknown> = Promise.resolve();
  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task);
    chain = run.catch(() => undefined);
    return run;
  }
  function assertOpen(): void {
    if (closed) throw new Error("the order store is closed");
  }

  const store: OrderStore = {
    get size() {
      return orders.size;
    },
    get logSize() {
      return logSize;
    },
    repairedTail: dropped,
    get: (ref) => orders.get(ref),
    put: (order) =>
      serial(async () => {
        assertOpen();
        await handle.appendFile(`${JSON.stringify(order)}\n`);
        orders.set(order.ref, order);
        logSize++;
      }),
    compact: () =>
      serial(async () => {
        assertOpen();
        const text = [...orders.values()].map((o) => `${JSON.stringify(o)}\n`);
        await writeFileAtomic(file, text.join(""), options);
        // rename replaced the file: the old handle still points at the old inode
        await handle.close();
        handle = await open(file, "a");
        logSize = orders.size;
      }),
    close: () =>
      serial(async () => {
        if (closed) return;
        closed = true;
        await handle.close();
      }),
    [Symbol.asyncDispose]: () => store.close(),
  };
  return store;
}
