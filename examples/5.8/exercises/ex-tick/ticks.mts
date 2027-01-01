// file: examples/5.8/exercises/ex-tick/ticks.mts
// Exercise: two schedules that must not overlap and must not die on an error
// (Section 5.8.5). A `@Cron` can be fired by hand (`fireOnTick()`); an `@Interval`
// cannot, so its work goes through a guard that a check can call directly.
import { Injectable } from "@nestjs/common";
import { Cron, Interval } from "@nestjs/schedule";

// What the two schedules do; a check passes its own, held by gates.
export abstract class TickWork {
  abstract report(): Promise<void>;
  abstract poll(): Promise<void>;
}

// 1. Write `guardTick`: it returns a function that runs `run`, except that while a
//    run is still going another call does nothing and resolves at once. When `run`
//    rejects, the guard hands the error to `onError` and resolves (the tick must
//    not throw), and the next call runs again.
export function guardTick(
  run: () => Promise<void>,
  onError: (error: unknown) => void,
): () => Promise<void> {
  void onError;
  return run;
}

@Injectable()
export class Ticks {
  readonly work: TickWork;
  readonly errors: unknown[] = [];
  readonly guardedPoll: () => Promise<void>;

  constructor(work: TickWork) {
    this.work = work;
    this.guardedPoll = guardTick(() => work.poll(), (error) => {
      this.errors.push(error);
    });
  }

  // 2. A second tick of the report must wait for the first (Section 5.8.5): add the
  //    option that makes it so.
  @Cron("0 2 * * *", { name: "report", timeZone: "UTC" })
  report(): Promise<void> {
    return this.work.report();
  }

  // An hour is far longer than a check lives: the check never waits for this tick.
  @Interval("poll", 3_600_000)
  poll(): Promise<void> {
    return this.guardedPoll();
  }
}
