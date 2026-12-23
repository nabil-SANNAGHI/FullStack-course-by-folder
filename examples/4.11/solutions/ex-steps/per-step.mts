// file: examples/4.11/solutions/ex-steps/per-step.mts
// Solution of exercise 5, part one (Section 4.11.4): one budget per step.
import type { RunPerStep, StepResult } from "../../exercises/ex-steps/clock.mts";

export const runPerStep: RunPerStep = async (steps, perStepMs, clock) => {
  const began = clock.now();
  const results: StepResult[] = [];
  for (const step of steps) {
    const budget = new AbortController();
    const timer = clock.setTimer(() => budget.abort(), perStepMs);
    const expired = new Promise<"timed out">((resolve) => {
      budget.signal.addEventListener("abort", () => resolve("timed out"), { once: true });
    });
    const work = (async (): Promise<"done" | "failed"> => {
      try {
        await step.run(budget.signal);
        return "done";
      } catch {
        return "failed";
      }
    })();
    const outcome = await Promise.race([work, expired]);
    timer.clear();
    const final = budget.signal.aborted ? "timed out" : outcome;
    results.push({ name: step.name, outcome: final });
  }
  return { results, elapsedMs: clock.now() - began };
};
