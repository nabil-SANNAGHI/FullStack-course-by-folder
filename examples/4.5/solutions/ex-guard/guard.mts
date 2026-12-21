// file: examples/4.5/solutions/ex-guard/guard.mts
// Solution to exercise 4 (Sections 4.5.6 and 4.5.7).
import { realpath } from "node:fs/promises";
import path from "node:path";

function inside(base: string, full: string): boolean {
  const rel = path.relative(base, full);
  const up = rel === ".." || rel.startsWith(".." + path.sep);
  return rel !== "" && !up && !path.isAbsolute(rel);
}

export async function resolveUnder(base: string, user: string): Promise<string | null> {
  const full = path.resolve(base, user);
  if (!inside(base, full)) return null;
  try {
    // a symlink inside base can lead out: compare the real locations
    return inside(await realpath(base), await realpath(full)) ? full : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return full; // a new file
    throw error;
  }
}
