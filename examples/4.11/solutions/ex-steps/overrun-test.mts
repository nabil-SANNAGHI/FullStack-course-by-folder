// file: examples/4.11/solutions/ex-steps/overrun-test.mts
// Solution of exercise 5, part two: three steps that hang, each given half the grace
// period, take one and a half grace periods in all.
import { fakeClock } from "../../exercises/ex-steps/clock.mts";
import type { RunPerStep, Step } from "../../exercises/ex-steps/clock.mts";

const hang = (name: string): Step => ({
  name,
  run: (signal) =>
    new Promise<void>((resolve) => {
      signal.addEventListener("abort", () => resolve(), { once: true });
    }),
});

export async function showsOverrun(run: RunPerStep, graceMs: number): Promise<boolean> {
  const clock = fakeClock();
  const steps = [hang("drain"), hang("pool"), hang("flush")];
  const perStepMs = graceMs / 2;
  const report = run(steps, perStepMs, clock);
  await clock.advance(perStepMs * steps.length);
  return (await report).elapsedMs > graceMs;
}
