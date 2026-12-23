// file: examples/4.11/exercises/ex-steps/per-step.mts
// Exercise 5, part one (Section 4.11.4): a shutdown that gives each step its own budget
// instead of one deadline for all. runPerStep runs the steps one after another. Each
// gets a new AbortController whose signal aborts after perStepMs on clock.setTimer; the
// step is not waited for after that: its outcome is "timed out" and the next step
// starts. A step that throws or rejects is "failed" and the next one still runs. Every
// timer is cleared when its step ends. elapsedMs is clock.now() at the end less at the
// start. Today it runs nothing.
import type { RunPerStep } from "./clock.mts";

export const runPerStep: RunPerStep = async (steps, perStepMs, clock) => {
  void steps;
  void perStepMs;
  void clock;
  return { results: [], elapsedMs: 0 };
};
