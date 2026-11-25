// file: acme-orders/web/src/perf/measure.tsx
import { Profiler } from "react";
import type { ProfilerOnRenderCallback, ReactNode } from "react";

type Phase = "mount" | "update" | "nested-update";
export type RenderEntry = {
  id: string;
  phase: Phase;
  actualDuration: number; // varies between runs: compare, never assert or print
  baseDuration: number;
};
export type RenderCounts = Record<string, Record<Phase, number>>;

// One log shared by many <Measure>s (Section 2.10.2). Counts, not timings: a test that
// asserts milliseconds fails on a slower machine.
export function createRenderLog() {
  const entries: RenderEntry[] = [];
  const onRender: ProfilerOnRenderCallback = (id, phase, actual, base) => {
    entries.push({ id, phase, actualDuration: actual, baseDuration: base });
  };
  // For each Profiler id: in how many commits it mounted, updated or nested-updated.
  const counts = (): RenderCounts => {
    const result: RenderCounts = {};
    for (const { id, phase } of entries) {
      const row = (result[id] ??= { mount: 0, update: 0, "nested-update": 0 });
      row[phase] += 1;
    }
    return result;
  };
  const clear = (): void => {
    entries.length = 0;
  };
  return { onRender, entries, counts, clear };
}

export type RenderLog = ReturnType<typeof createRenderLog>;

type MeasureProps = { id: string; log: RenderLog; children: ReactNode };

// A named Profiler. Put it inside the component you measure, around what it renders:
// a Profiler outside a skipped component still reports its own update (Section 2.10.3).
export function Measure({ id, log, children }: MeasureProps) {
  return (
    <Profiler id={id} onRender={log.onRender}>
      {children}
    </Profiler>
  );
}
