// file: examples/4.10/inspect-signal.mts
// Starts a child (this file, "child") with no inspector flag, sends it SIGUSR1 by pid
// and reads its stderr for the inspector's listening line; then asks the listener for
// /json/list (read only, no debugger command is sent). A second child runs with
// --disable-sigusr1 and gets the same signal. Port and id are replaced in the output.
// Both children are killed by pid in `finally`. Bounded waits. Linux or macOS.
// Usage: node examples/4.10/inspect-signal.mts
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { get } from "node:http";

const env = { ...process.env };
delete env["NODE_OPTIONS"];
const wait = async (done: () => boolean, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (!done()) {
    if (Date.now() > end) return false;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return true;
};
const start = (flags: string[]): { child: ChildProcess; err: () => string } => {
  const child = spawn(process.execPath, [...flags, process.argv[1] ?? "", "child"],
    { env, stdio: ["ignore", "pipe", "pipe"] });
  let text = "";
  child.stderr?.setEncoding("utf8");
  child.stderr?.on("data", (chunk: string) => (text += chunk));
  return { child, err: () => text };
};
const stop = async (child: ChildProcess): Promise<void> => {
  if (child.exitCode === null && child.signalCode === null) {
    process.kill(child.pid ?? 0, "SIGKILL");
  }
  await wait(() => child.exitCode !== null || child.signalCode !== null, 5_000);
};
const json = (port: string): Promise<unknown> =>
  new Promise((resolve, reject) => {
    get({ host: "127.0.0.1", port, path: "/json/list", timeout: 3_000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => (body += chunk));
      res.on("end", () => resolve(JSON.parse(body)));
    }).on("error", reject);
  });

if (process.argv[2] === "child") {
  setInterval(() => undefined, 1_000);
  console.log("ready");
} else {
  const plain = start([]);
  const guarded = start(["--disable-sigusr1"]);
  try {
    for (const { child } of [plain, guarded]) {
      const ready = await wait(() => child.stdout?.readableLength !== 0, 10_000);
      if (!ready) throw new Error("child did not start");
    }
    console.log(`before the signal: stderr is ${JSON.stringify(plain.err())}`);
    process.kill(plain.child.pid ?? 0, "SIGUSR1");
    const seen = await wait(() => plain.err().includes("ws://"), 10_000);
    const line = plain.err().split("\n").find((l) => l.includes("ws://")) ?? "";
    const m = /ws:\/\/([\d.]+):(\d+)\/([0-9a-f-]+)/.exec(line);
    console.log(`flagless child, after SIGUSR1: listening line seen ${seen}`);
    console.log(`  ${line.replace(/:\d+\//, ":<port>/").replace(/\/[0-9a-f-]{36}/,
      "/<id>")}`);
    console.log(`  host ${m?.[1]}, port is the docs default 9229: ${m?.[2] === "9229"}`);
    const list = (await json(m?.[2] ?? "0")) as Array<Record<string, unknown>>;
    const keys = Object.keys(list[0] ?? {});
    console.log(`GET /json/list: ${list.length} entry, ${keys.length} keys:`);
    console.log(`  ${keys.slice(0, 4).join(", ")},`);
    console.log(`  ${keys.slice(4).join(", ")}`);
    console.log(`  still running: ${plain.child.exitCode === null}`);
    process.kill(guarded.child.pid ?? 0, "SIGUSR1");
    await wait(() => guarded.child.exitCode !== null || guarded.child.signalCode !== null,
      3_000);
    const gone = guarded.child.exitCode !== null || guarded.child.signalCode !== null;
    console.log(`--disable-sigusr1 child, 3 s after SIGUSR1: still running ${!gone}, ` +
      `"ws://" in stderr ${guarded.err().includes("ws://")}`);
  } finally {
    await stop(plain.child);
    await stop(guarded.child);
  }
}
