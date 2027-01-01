// file: examples/5.10/coordinator-cut.mts
// A cut copy of the shutdown coordinator of Section 4.11.11
// (acme-orders/server/src/shutdown/shutdown.mts): named steps run in order, the first
// SIGTERM or SIGINT starts them, a second one exits at once with code 1. The real one
// also has one deadline for all steps, a log line per step and a flush; this copy has
// none of them, and its `say` writes a plain line instead of a log row. The real
// `startApp` holds the process with a timer while a shutdown runs; so does this copy.
import { writeSync } from "node:fs";

export interface Step {
  readonly name: string;
  run(): Promise<void> | void;
}

export const say = (line: string): void => void writeSync(1, `${line}\n`);

export function createCoordinator(steps: readonly Step[]): { installSignals(): void } {
  let seen = 0;
  async function run(): Promise<void> {
    setInterval(() => undefined, 1_000_000); // held until exit: an idle loop would end
    for (const step of steps) {
      say(`coordinator: step ${step.name}`);
      await step.run();
    }
    process.exit(0);
  }
  return {
    installSignals(): void {
      for (const signal of ["SIGTERM", "SIGINT"]) {
        process.on(signal, () => {
          seen += 1;
          if (seen > 1) {
            say("coordinator: second signal, exit now");
            process.exit(1);
          }
          void run();
        });
      }
    },
  };
}
