// file: examples/4.9/child-noerror.mts
// A failed start with no 'error' listener throws, as any EventEmitter does (4.6.3).
import { spawn } from "node:child_process";

const child = spawn("no-such-binary-xyz");
child.on("close", (code) => console.log(`close ${code}`));
