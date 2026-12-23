// file: examples/4.10/memory-fields.mts
// Which memoryUsage() fields move for strings on the heap and for a Buffer.
// Prints names and true/false only: the byte counts vary between runs.
import { memoryUsage } from "node:process";

const MIB = 1024 * 1024;
type Usage = ReturnType<typeof memoryUsage>;

function moved(before: Usage, after: Usage): string {
  const names = Object.keys(before) as (keyof Usage)[];
  const grew = names.filter((name) => after[name] - before[name] > 5 * MIB);
  return grew.length === 0 ? "(none)" : grew.join(", ");
}

console.log(`fields: ${Object.keys(memoryUsage()).join(", ")}`);
console.log(`typeof memoryUsage.rss(): ${typeof memoryUsage.rss()}`);

const start = memoryUsage();
const strings = Array.from({ length: 400_000 }, (_, i) => `order-${i}-${i * 7}`);
const afterStrings = memoryUsage();
const stringsMoved = moved(start, afterStrings);
console.log(`${strings.length} strings, grew by over 5 MiB: ${stringsMoved}`);

const crate = Buffer.alloc(50 * MIB);
const afterBuffer = memoryUsage();
const bufferMoved = moved(afterStrings, afterBuffer);
console.log(`${crate.length / MIB} MiB Buffer, grew by over 5 MiB: ${bufferMoved}`);
