// file: examples/4.5/solutions/ex-lines/lines.mts
// Solution to exercise 1 (Sections 4.5.3 and 4.5.4).
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

export async function firstLines(file: string, count: number): Promise<string[]> {
  const input = createReadStream(file);
  const lines = createInterface({ input, crlfDelay: Infinity });
  const found: string[] = [];
  try {
    for await (const line of lines) {
      found.push(line);
      if (found.length >= count) break;
    }
  } finally {
    lines.close();
    input.destroy(); // readline leaves the stream, and its descriptor, open
  }
  return found;
}
