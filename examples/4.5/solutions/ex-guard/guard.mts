// file: examples/4.5/solutions/ex-guard/guard.mts
// Solution to exercise 4 (Sections 4.5.6 and 4.5.7).
import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

function inside(base: string, full: string): boolean {
  const rel = path.relative(base, full);
  const up = rel === ".." || rel.startsWith(".." + path.sep);
  return rel !== "" && !up && !path.isAbsolute(rel);
}

// The real location of `full`. A name that does not exist yet has no real path: take
// the nearest folder that does, and refuse a dangling symlink (it exists, as a link).
async function realLocation(full: string): Promise<string | null> {
  try {
    return await realpath(full);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    if (await lstat(full).then(() => true, () => false)) return null;
    const parent = await realLocation(path.dirname(full));
    return parent === null ? null : path.join(parent, path.basename(full));
  }
}

export async function resolveUnder(base: string, user: string): Promise<string | null> {
  const full = path.resolve(base, user);
  if (!inside(base, full)) return null;
  const real = await realLocation(full);
  return real !== null && inside(await realpath(base), real) ? full : null;
}
