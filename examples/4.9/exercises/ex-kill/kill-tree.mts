// file: examples/4.9/exercises/ex-kill/kill-tree.mts
// Exercise 4 (Section 4.9.6): end a shell child AND what the shell started. The child
// was spawned with `detached: true`, so it leads a process group of its own.
// killTree(child) sends SIGKILL to that whole group, then resolves once the child has
// exited. It resolves too, without throwing, when the child is already gone.
// Today only the shell is killed and its descendant runs on. Fix it.
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";

export async function killTree(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill("SIGKILL");
  await exited;
}
