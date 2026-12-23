// file: examples/4.11/solutions/ex-exit/exit-code.mts
// Solution of exercise 1 (Section 4.11.2): 128 plus the number in the signal table.
import { constants } from "node:os";

const table: Readonly<Record<string, number>> = constants.signals;

export function exitCodeFor(signal: string): number {
  const number = Object.hasOwn(table, signal) ? table[signal] : undefined;
  if (number === undefined) throw new RangeError(`not a signal name: ${signal}`);
  return 128 + number;
}
