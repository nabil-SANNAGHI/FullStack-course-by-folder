// file: examples/4.2/culprits.mts (everyday synchronous calls and how long they block)
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function time(label: string, fn: () => unknown): void {
  const start = performance.now();
  const result = fn();
  const ms = Math.round(performance.now() - start);
  console.log(`${label}: ${ms} ms${typeof result === "string" ? ` (${result})` : ""}`);
}

const orders = Array.from({ length: 300_000 }, (_, id) => (
  { id, sku: `SKU-${id % 500}`, qty: (id % 5) + 1, note: "gift wrap please" }));
let text = "";
time("JSON.stringify 300,000 orders", () => {
  text = JSON.stringify(orders);
  return `${text.length} characters`;
});
time("JSON.parse of that text", () => JSON.parse(text));

const numbers = Array.from({ length: 1_000_000 }, (_, i) => (i * 7919) % 1_000_003);
time("sort 1,000,000 numbers", () => numbers.sort((a, b) => a - b));

const file = join(tmpdir(), "acme-big-300mb.bin");
writeFileSync(file, Buffer.alloc(300 * 1024 * 1024, 1));
time("readFileSync of a 300 MB file", () => readFileSync(file).length.toString());
rmSync(file);
