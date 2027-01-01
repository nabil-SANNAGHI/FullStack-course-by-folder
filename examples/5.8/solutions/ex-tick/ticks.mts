// file: examples/5.8/solutions/ex-tick/ticks.mts
// Solution of examples/5.8/exercises/ex-tick/ticks.mts: a guard that skips an overlap
// and keeps an error from leaving the tick, and `waitForCompletion` on the cron.
import { Injectable } from "@nestjs/common";
import { Cron, Interval } from "@nestjs/schedule";

// What the two schedules do; a check passes its own, held by gates.
export abstract class TickWork {
  abstract report(): Promise<void>;
  abstract poll(): Promise<void>;
}

export function guardTick(
  run: () => Promise<void>,
  onError: (error: unknown) => void,
): () => Promise<void> {
  let running = false;
  return async () => {
    if (running) return;
    running = true;
    try {
      await run();
    } catch (error: unknown) {
      onError(error);
    } finally {
      running = false;
    }
  };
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

  @Cron("0 2 * * *", { name: "report", timeZone: "UTC", waitForCompletion: true })
  report(): Promise<void> {
    return this.work.report();
  }

  // An hour is far longer than a check lives: the check never waits for this tick.
  @Interval("poll", 3_600_000)
  poll(): Promise<void> {
    return this.guardedPoll();
  }
}
