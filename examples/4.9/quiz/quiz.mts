// file: examples/4.9/quiz/quiz.mts
// Items 1 to 5, 7 and 9 of the 4.9.15 quiz: one line of output each. Every wait is
// bounded and every child is killed by pid.
import cluster from "node:cluster";
import { execFile, exec, fork, spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { withContext } from "../request-context.mts";

const node = process.execPath;
const hang = "setInterval(() => {}, 1000)";
const bounded = <T,>(p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(no, 10_000, "timeout"))]);

const shellOut = await promisify(exec)("echo a; echo b");
console.log("1 exec:", JSON.stringify(shellOut.stdout));
try {
  await promisify(execFile)("echo a; echo b");
} catch (error) {
  console.log("1 execFile:", (error as { code: string }).code);
}

const missing = spawn("no-such-binary-xyz", []);
const seen: string[] = [];
const closed = new Promise((resolve) => missing.on("close", resolve));
for (const name of ["spawn", "error", "exit", "close"]) {
  missing.on(name, () => seen.push(name));
}
await bounded(closed);
console.log("2", seen.join(" "));

const childFile = fileURLToPath(new URL("./quiz-child.mts", import.meta.url));
const asked = (reply: Promise<unknown[]>) => bounded(reply).then(([text]) => text);
const forked = fork(childFile, { serialization: "json" });
const reply = once(forked, "message");
withContext({ requestId: "r1", tenantId: "t1" }, () => {
  forked.send({ map: new Map([[1, 2]]) });
});
console.log("3 and 9", await asked(reply));
forked.kill("SIGKILL");
await once(forked, "exit");

const workerFile = fileURLToPath(new URL("./quiz-worker.mts", import.meta.url));
cluster.setupPrimary({ exec: workerFile });
const worker = cluster.fork();
await bounded(once(worker, "online"));
const gone = once(worker, "exit");
worker.kill("SIGKILL");
await bounded(gone);
console.log("4", worker.exitedAfterDisconnect);

const slow = spawn(node, ["-e", hang], { timeout: 300 });
const [code, signal] = await bounded(once(slow, "close"));
console.log("5", `code=${code} signal=${signal}`);

try {
  await promisify(execFile)(node, ["-e", "console.log('x'.repeat(5000))"],
    { maxBuffer: 1000 });
} catch (error) {
  console.log("7", (error as { code: string }).code);
}
