// file: examples/4.1/threads.mts
// Linux only: each thread of this process is a folder under /proc/self/task.
import { readdirSync, readFile, readFileSync } from "node:fs";

function threadNames(): string[] {
  return readdirSync("/proc/self/task")
    .map((id) => readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim())
    .sort();
}

function show(label: string, names: string[]): void {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  console.log(`${label}: ${names.length} threads`);
  for (const [name, n] of counts) console.log(`  ${name} x${n}`);
}

show("at start", threadNames());
readFile(import.meta.filename, () => {
  show("after readFile", threadNames());
});
