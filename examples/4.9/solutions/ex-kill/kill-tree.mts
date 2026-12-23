// file: examples/4.9/solutions/ex-kill/kill-tree.mts
// Solution of exercise 4 (answer key: Section 4.9.16).
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";

export async function killTree(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  try {
    // A negative pid addresses the whole process group (Section 4.9.6).
    process.kill(-(child.pid as number), "SIGKILL");
  } catch {
    return; // the group is already gone
  }
  await exited;
}
