// file: examples/4.10/cpu-work.mts
// A stand-in for one slow request handler: main calls handle, handle calls
// parseLine and then checksum. Profiled by cpu-capture.mts and by --cpu-prof.
import { fileURLToPath } from "node:url";

export function parseLine(line: string): number[] {
  return line.split(",").map(Number);
}

export function checksum(values: number[]): number {
  let h = 0;
  for (let round = 0; round < 10_000; round++) {
    for (const v of values) h = (Math.imul(h, 31) + v) | 0;
  }
  return h;
}

function handle(line: string): number {
  return checksum(parseLine(line));
}

export function main(): number {
  let total = 0;
  for (let i = 0; i < 4_000; i++) {
    total = (total + handle(`${i},${i * 2},${i * 3},${i * 5},${i * 7}`)) | 0;
  }
  return total;
}

// Not `import.meta.main` (Stability 1, Section 4.9.12): compare the entry path.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`checksum total: ${main()}`);
}
