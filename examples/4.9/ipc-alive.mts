// file: examples/4.9/ipc-alive.mts
// Parent: does a child that registered no 'message' listener stay alive? (bounded)
import { fork, type ChildProcess } from "node:child_process";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const exited = (child: ChildProcess) =>
  new Promise<number | null>((resolve) => child.once("exit", (code) => resolve(code)));

for (const arg of ["plain", "listen"]) {
  const child = fork(new URL("./ipc-child-alive.mts", import.meta.url), [arg]);
  const done = exited(child);
  await new Promise((resolve) => child.once("message", resolve));
  const early = await Promise.race([done, wait(500).then(() => "still alive")]);
  console.log(`${arg}: after 500 ms ->`, early, `(connected ${child.connected})`);
  if (child.connected) {
    const gone = new Promise((resolve) => child.once("disconnect", resolve));
    child.disconnect();
    await gone;
    console.log(`${arg}: 'disconnect' event, connected ${child.connected}`);
    const code = await Promise.race([done, wait(5_000).then(() => "timeout")]);
    console.log(`${arg}: after disconnect() -> exit code`, code);
  }
  child.kill();
}
