// file: examples/4.3/clinic/b-fixed.mts (case b: collect, then one concat)
const count = Number(process.argv[2]);
const chunk = Buffer.alloc(1024, 1);

const start = performance.now();
const parts: Buffer[] = [];
for (let i = 0; i < count; i++) parts.push(chunk);
const all = Buffer.concat(parts);
const ms = performance.now() - start;

console.log("one concat :", count, "chunks,", all.length, "bytes,", ms.toFixed(1), "ms");
