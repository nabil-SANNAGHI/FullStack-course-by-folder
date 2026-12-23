// file: examples/4.10/solutions/ex-guard/guard.mts
// Solution of exercise 4 (Section 4.10.8): run, then count what is still alive.
import { queryObjects } from "node:v8";

export interface GuardOptions {
  readonly calls: number;
  readonly maxLive: number;
  readonly cls: new (...args: never[]) => object;
}

export function leakGuard(
  makeWork: () => (i: number) => void,
  options: GuardOptions,
): { live: number; ok: boolean } {
  const work = makeWork();
  for (let i = 0; i < options.calls; i++) work(i);
  const live = queryObjects(options.cls, { format: "count" });
  return { live, ok: live <= options.maxLive };
}
