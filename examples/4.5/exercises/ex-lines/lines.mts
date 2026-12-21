// file: examples/4.5/exercises/ex-lines/lines.mts
// Exercise 1 (Sections 4.5.3 and 4.5.4): the first `count` lines of a file, read with
// readline, and the file closed when you stop early. Today the descriptor stays open.
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

export async function firstLines(file: string, count: number): Promise<string[]> {
  const input = createReadStream(file);
  const lines = createInterface({ input, crlfDelay: Infinity });
  const found: string[] = [];
  for await (const line of lines) {
    found.push(line);
    if (found.length >= count) break;
  }
  return found;
}
