// file: examples/4.5/exercises/ex-append/append.mts
// Exercise 3 (Section 4.5.5): add one JSON line to a file. 1,000 calls started at
// once must leave 1,000 whole lines, in the order the calls were made. Today a call
// reads the file, adds a line and writes it all back, so calls overwrite each other.
import { readFile, writeFile } from "node:fs/promises";

export async function appendRecord(file: string, record: unknown): Promise<void> {
  let text = "";
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  await writeFile(file, `${text}${JSON.stringify(record)}\n`);
}
