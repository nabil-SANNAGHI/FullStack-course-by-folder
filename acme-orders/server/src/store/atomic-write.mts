// file: acme-orders/server/src/store/atomic-write.mts
// Replace a file so a reader, or a crash, sees the old content or the new, never half
// (Section 4.5.5). The temporary lives in the target's folder: rename cannot cross a
// file system (EXDEV).
import { open, rename, rm } from "node:fs/promises";
import path from "node:path";

export interface AtomicWriteOptions {
  readonly mode?: number;
  // A test seam: runs after the temporary is flushed and before the rename.
  readonly beforeRename?: (tempPath: string) => void | Promise<void>;
}

let counter = 0;

export async function writeFileAtomic(
  target: string,
  data: string | Uint8Array,
  options: AtomicWriteOptions = {},
): Promise<void> {
  const folder = path.dirname(target);
  const name = `.${path.basename(target)}.${process.pid}-${counter++}.tmp`;
  const temp = path.join(folder, name);
  try {
    {
      await using handle = await open(temp, "wx", options.mode);
      await handle.writeFile(data);
      await handle.sync(); // data to the device before the name changes
    }
    await options.beforeRename?.(temp);
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
  // The rename lives in the folder: flush that too (observed on Linux only).
  await using directory = await open(folder, "r");
  await directory.sync();
}
