// file: examples/4.9/broken/child-timed-out.mts
// Does not compile: @types/node 26.6.6 declares no `timedOut` on a child process.
import { spawn } from "node:child_process";

const child = spawn(process.execPath, ["-e", ""], { timeout: 300 });
console.log(child.timedOut);
