// file: examples/3.10/perf-app/analyze-zod.mjs
// Section 3.10.5: reads `next analyze export` JSON Lines on stdin and prints the client
// chunks that hold a module from node_modules/zod. Usage: <export> | node analyze-zod.mjs
import { readFileSync } from "node:fs";

const lines = readFileSync(0, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const hits = lines.filter(
  (l) =>
    l.type === "output" &&
    l.filename.includes("/static/chunks/") &&
    l.modules.some((m) => m.includes("node_modules/zod")),
);
console.log(`${lines.length} records, ${hits.length} client chunks with zod`);
for (const h of hits) console.log(`  ${h.filename.split("/").pop()}`);
