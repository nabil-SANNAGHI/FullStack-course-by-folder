// file: examples/3.10/solutions/ex-budget/ex-budget.mts
import { readFileSync } from "node:fs";

export async function routeBytes(
  base: string,
  path: string,
  appDir: string,
): Promise<number> {
  const html = await (await fetch(base + path)).text();
  const srcs = new Set(
    [...html.matchAll(/src="(\/_next\/static\/[^"?]+\.js)/g)].map((m) => m[1] ?? ""),
  );
  let total = 0;
  for (const src of srcs) {
    total += readFileSync(`${appDir}/.next/${src.slice("/_next/".length)}`).length;
  }
  return total;
}

export function withinBudget(bytes: number, limit: number): boolean {
  return bytes <= limit;
}
