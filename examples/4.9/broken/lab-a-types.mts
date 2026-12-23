// file: examples/4.9/broken/lab-a-types.mts
// Does not compile: the two typing gaps that Lab A works around (Section 4.9.11).
import type { ExecFileException } from "node:child_process";

export const timed = (error: ExecFileException) => error.timedOut;
export const stop = () => process.disconnect();
