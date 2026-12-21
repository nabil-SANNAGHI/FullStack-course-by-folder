// file: examples/4.5/exercises/ex-guard/guard.mts
// Exercise 4 (Sections 4.5.6 and 4.5.7): the absolute path of `user` under `base`, or
// null when it leads outside, also through a symlink. A name that merely starts with
// two dots ("..a") is a legal file name. Today a prefix test lets several cases in.
import path from "node:path";

export async function resolveUnder(base: string, user: string): Promise<string | null> {
  const full = path.resolve(base, user);
  return full.startsWith(base) ? full : null;
}
