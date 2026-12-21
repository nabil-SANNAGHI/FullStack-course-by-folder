// file: examples/4.5/solutions/ex-copy/copy.mts
// Solution to exercise 2 (Sections 4.5.4 and 4.5.5).
import { createReadStream, createWriteStream } from "node:fs";
import { rename, rm } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

export interface CopyOptions {
  readonly beforeRename?: (tempPath: string) => void | Promise<void>;
}

export async function copyAtomic(
  from: string,
  to: string,
  options: CopyOptions = {},
): Promise<void> {
  // same folder as the target: rename cannot cross a file system
  const temp = path.join(path.dirname(to), `.${path.basename(to)}.${process.pid}.tmp`);
  try {
    await pipeline(createReadStream(from), createWriteStream(temp, { flags: "wx" }));
    await options.beforeRename?.(temp);
    await rename(temp, to);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}
