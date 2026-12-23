// file: examples/4.9/solutions/ex-ipc/diff-ipc.mts
// Solution of exercise 2 (answer key: Section 4.9.16).
import { fork } from "node:child_process";
import { once } from "node:events";
import { isDeepStrictEqual } from "node:util";

export type Changed = { json: string[]; advanced: string[] };
type Mode = "json" | "advanced";
const childUrl = new URL("../../exercises/ex-ipc/echo-child.mts", import.meta.url);

async function echo(mode: Mode, value: object): Promise<Record<string, unknown>> {
  const child = fork(childUrl, { serialization: mode });
  try {
    const reply = once(child, "message", { signal: AbortSignal.timeout(5000) });
    child.send(value);
    const [message] = await reply;
    return message as Record<string, unknown>;
  } finally {
    child.kill("SIGKILL");
    if (child.exitCode === null && child.signalCode === null) await once(child, "exit");
  }
}

export async function diffIpc(value: Record<string, unknown>): Promise<Changed> {
  const changed = (back: Record<string, unknown>): string[] =>
    Object.keys(value).filter(
      (key) => !(key in back) || !isDeepStrictEqual(back[key], value[key]),
    );
  return {
    json: changed(await echo("json", value)),
    advanced: changed(await echo("advanced", value)),
  };
}
