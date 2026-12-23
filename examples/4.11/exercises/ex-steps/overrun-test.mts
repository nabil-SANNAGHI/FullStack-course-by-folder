// file: examples/4.11/exercises/ex-steps/overrun-test.mts
// Exercise 5, part two: the test that shows why per-step budgets do not nest.
// showsOverrun(run, graceMs) builds a fake clock (fakeClock from ./clock.mts) and three
// steps that hang until their signal aborts, runs them with `run` and a budget per step
// of graceMs / 2 (each step alone fits the grace period), drives the clock past the end
// with advance, and returns true when the shutdown took longer than graceMs. It must be
// true for your runPerStep and false for a runner with one budget for all steps. Today
// it returns false always.
import type { RunPerStep } from "./clock.mts";

export async function showsOverrun(run: RunPerStep, graceMs: number): Promise<boolean> {
  void run;
  void graceMs;
  return false;
}
