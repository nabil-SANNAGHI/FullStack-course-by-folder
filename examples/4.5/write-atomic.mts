// file: examples/4.5/write-atomic.mts
// Replace a file without ever exposing half of it: temp file, flush, rename.
import { open, rename, rm } from "node:fs/promises";

export async function writeFileAtomic(
  target: string,
  data: string,
  beforeRename: () => Promise<void> = async () => {},
): Promise<void> {
  const temp = `${target}.${process.pid}.tmp`; // same folder as the target
  try {
    {
      await using handle = await open(temp, "wx"); // "wx": fail if it exists
      await handle.writeFile(data);
      await handle.sync(); // ask for the data to reach the device
    } // the handle is closed here
    await beforeRename();
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}
