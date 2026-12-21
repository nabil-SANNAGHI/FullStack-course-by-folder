// file: examples/4.5/solutions/ex-append/append.mts
// Solution to exercise 3 (Section 4.5.5).
import { appendFile } from "node:fs/promises";

const tails = new Map<string, Promise<unknown>>(); // one chain per file

export function appendRecord(file: string, record: unknown): Promise<void> {
  const previous = tails.get(file) ?? Promise.resolve();
  const run = previous.then(() => appendFile(file, `${JSON.stringify(record)}\n`));
  const tail = run.catch(() => undefined); // a failed call must not block the next
  tails.set(file, tail);
  void tail.then(() => {
    if (tails.get(file) === tail) tails.delete(file); // no chain kept for an idle file
  });
  return run;
}
