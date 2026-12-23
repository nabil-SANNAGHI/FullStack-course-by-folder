// file: acme-orders/server/src/diag/snapshot-trigger.mts
// A snapshot trigger (Section 4.10.11): one heap snapshot at a time, refused when one was
// taken lately or the heap is large. The file name is built here from the clock and holds
// no caller input; the folder is private to this user; only the newest files are kept.
import { chmodSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { getHeapStatistics, writeHeapSnapshot } from "node:v8";

export type TriggerResult =
  | { readonly ok: true; readonly file: string }
  | { readonly ok: false; readonly reason: "too-soon" | "heap-too-large" };

export interface SnapshotTrigger {
  trigger(): TriggerResult;
}

export interface SnapshotTriggerOptions {
  readonly dir: string;
  readonly maxFiles: number;
  readonly minIntervalMs: number;
  readonly maxHeapBytes: number; // refuse above: a capture needs about twice the heap
  readonly now?: () => number;
  readonly write?: (file: string) => unknown;
  readonly heapUsed?: () => number;
}

const NAME = /^heap-(\d+)\.heapsnapshot$/;

export function createSnapshotTrigger(options: SnapshotTriggerOptions): SnapshotTrigger {
  const { dir, maxFiles, minIntervalMs, maxHeapBytes } = options;
  const {
    now = Date.now,
    write = writeHeapSnapshot,
    heapUsed = () => getHeapStatistics().used_heap_size,
  } = options;
  let lastAt: number | undefined;

  return {
    trigger(): TriggerResult {
      const at = now();
      if (lastAt !== undefined && at - lastAt < minIntervalMs) {
        return { ok: false, reason: "too-soon" };
      }
      if (heapUsed() > maxHeapBytes) return { ok: false, reason: "heap-too-large" };
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      chmodSync(dir, 0o700); // also a folder that already existed
      const file = path.join(dir, `heap-${at}.heapsnapshot`);
      write(file); // synchronous: the loop waits for it
      chmodSync(file, 0o600);
      lastAt = at;
      const kept = readdirSync(dir)
        .flatMap((name) => (NAME.test(name) ? [name] : []))
        .sort((a, b) => Number(NAME.exec(a)?.[1]) - Number(NAME.exec(b)?.[1]));
      for (const old of kept.slice(0, Math.max(0, kept.length - maxFiles))) {
        rmSync(path.join(dir, old));
      }
      return { ok: true, file };
    },
  };
}
