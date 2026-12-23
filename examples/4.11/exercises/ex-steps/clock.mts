// file: examples/4.11/exercises/ex-steps/clock.mts
// Given, not to edit (exercise 5, Section 4.11.4): the types and a fake clock. Time moves
// only when a test calls advance(ms), so no check waits and none depends on speed.
export interface Step {
  readonly name: string;
  run(signal: AbortSignal): Promise<void> | void; // the signal aborts at the budget
}
export interface Timer {
  clear(): void;
}
export interface Clock {
  setTimer(fn: () => void, ms: number): Timer;
  now(): number; // fake milliseconds
}
export interface StepResult {
  readonly name: string;
  readonly outcome: "done" | "timed out" | "failed";
}
export interface Report {
  readonly results: readonly StepResult[];
  readonly elapsedMs: number; // clock.now() at the end less clock.now() at the start
}
export type RunPerStep = (
  steps: readonly Step[],
  perStepMs: number,
  clock: Clock,
) => Promise<Report>;

export interface FakeClock extends Clock {
  pending(): number; // timers set and neither fired nor cleared
  advance(ms: number): Promise<void>; // fires due timers in order, letting promises run
}

export function fakeClock(): FakeClock {
  let now = 0;
  let next = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));
  return {
    setTimer(fn, ms) {
      const id = next++;
      timers.set(id, { at: now + ms, fn });
      return { clear: () => void timers.delete(id) };
    },
    now: () => now,
    pending: () => timers.size,
    async advance(ms) {
      const target = now + ms;
      for (;;) {
        await settle();
        const due = [...timers.entries()]
          .filter(([, timer]) => timer.at <= target)
          .sort(([ia, a], [ib, b]) => a.at - b.at || ia - ib)[0];
        if (due === undefined) break;
        timers.delete(due[0]);
        now = Math.max(now, due[1].at);
        due[1].fn();
      }
      now = target;
      await settle();
    },
  };
}
