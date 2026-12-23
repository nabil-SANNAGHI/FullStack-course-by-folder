// file: examples/4.9/child-stdio.mts
// stdio: 'pipe' (the default) reaches the parent as a stream, 'inherit' goes straight
// to the parent's own stdout, 'ignore' drops it; execFile hands back a buffered string.
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { promisify } from "node:util";

const node = process.execPath;
const script = ["-e", "console.log('line from child')"];

const piped = spawn(node, script);
let text = "";
piped.stdout.setEncoding("utf8").on("data", (chunk: string) => (text += chunk));
await once(piped, "close");
console.log(`pipe:    parent read ${JSON.stringify(text)}`);

const inherited = spawn(node, script, { stdio: "inherit" });
console.log(`inherit: child.stdout is ${inherited.stdout}`);
await once(inherited, "close");

const ignored = spawn(node, script, { stdio: "ignore" });
await once(ignored, "close");
console.log(`ignore:  child.stdout is ${ignored.stdout}`);

const { stdout } = await promisify(execFile)(node, script);
console.log(`execFile: buffered ${JSON.stringify(stdout)}`);
