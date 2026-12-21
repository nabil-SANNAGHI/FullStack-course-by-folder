// file: examples/4.3/clinic/b-broken.mts (case b: concat inside the loop)
const count = Number(process.argv[2]);
const chunk = Buffer.alloc(1024, 1);

const start = performance.now();
let all = Buffer.alloc(0);
for (let i = 0; i < count; i++) all = Buffer.concat([all, chunk]);
const ms = performance.now() - start;

console.log("loop concat:", count, "chunks,", all.length, "bytes,", ms.toFixed(0), "ms");
