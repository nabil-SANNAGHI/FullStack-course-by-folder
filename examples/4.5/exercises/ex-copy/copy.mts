// file: examples/4.5/exercises/ex-copy/copy.mts
// Exercise 2 (Sections 4.5.4 and 4.5.5): copy `from` to `to` so a reader or a crash
// sees the old `to` or the whole new one. Stream into a temporary in the target's
// folder, call options.beforeRename(temp), then rename. Today it writes `to` directly.
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";

export interface CopyOptions {
  readonly beforeRename?: (tempPath: string) => void | Promise<void>;
}

export async function copyAtomic(
  from: string,
  to: string,
  _options: CopyOptions = {},
): Promise<void> {
  await pipeline(createReadStream(from), createWriteStream(to));
}
