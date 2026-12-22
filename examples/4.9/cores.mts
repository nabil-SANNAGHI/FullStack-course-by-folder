// file: examples/4.9/cores.mts
// Two ways to ask how many cores there are (os.availableParallelism: Node.js v19.4.0).
import os from "node:os";

console.log(`availableParallelism ${os.availableParallelism()}`);
console.log(`cpus().length ${os.cpus().length}`);
