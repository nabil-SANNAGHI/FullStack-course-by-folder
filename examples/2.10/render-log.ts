// file: examples/2.10/render-log.ts
import type { ProfilerOnRenderCallback } from "react";

type Phase = "mount" | "update" | "nested-update";
export type RenderEntry = {
  id: string;
  phase: Phase;
  actualDuration: number; // varies between runs: compare, never print
  baseDuration: number;
};

// One log shared by many <Profiler>s: pass `onRender` to each of them.
export function createRenderLog() {
  const entries: RenderEntry[] = [];
  const onRender: ProfilerOnRenderCallback = (id, phase, actual, base) => {
    entries.push({ id, phase, actualDuration: actual, baseDuration: base });
  };
  // "id:phase" lines in commit order, for example ["row:update", "list:update"].
  const lines = (): string[] => entries.map((e) => `${e.id}:${e.phase}`);
  // How many commits each Profiler took part in.
  const counts = (): Record<string, number> => {
    const result: Record<string, number> = {};
    for (const e of entries) result[e.id] = (result[e.id] ?? 0) + 1;
    return result;
  };
  const clear = (): void => {
    entries.length = 0;
  };
  return { onRender, entries, lines, counts, clear };
}
