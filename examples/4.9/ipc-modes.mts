// file: examples/4.9/ipc-modes.mts
// Parent: sends one payload to a forked child under each serialization and prints
// what the child saw. A BigInt is sent on its own, because under 'json' it throws.
import { fork } from "node:child_process";

type Mode = "json" | "advanced";
type Reply = { kinds: Record<string, string>; isBuffer: boolean; back: object };
const childUrl = new URL("./ipc-echo.mts", import.meta.url);

async function ask(mode: Mode, payload: object): Promise<Reply | string> {
  const child = fork(childUrl, { serialization: mode });
  const timer = setTimeout(() => child.kill(), 10_000);
  try {
    const answer = new Promise<Reply>((resolve, reject) => {
      child.once("message", (message) => resolve(message as Reply));
      child.once("error", reject);
      child.once("exit", () => reject(new Error("child exited without a reply")));
    });
    answer.catch(() => undefined);
    child.send(payload);
    return await answer;
  } catch (error) {
    return `${(error as Error).message}`;
  } finally {
    clearTimeout(timer);
    child.kill();
  }
}

const payload = { map: new Map([[1, 2]]), set: new Set([1]), d: new Date(0),
  n: NaN, u: undefined, buf: Buffer.from("hi") };
for (const mode of ["json", "advanced"] as const) {
  const reply = await ask(mode, payload);
  if (typeof reply === "string") throw new Error(reply);
  const { back, ...seen } = reply;
  const kinds = Object.entries(seen.kinds).map(([key, name]) => `${key}=${name}`);
  console.log(`${mode}:`, kinds.join(" "), `(isBuffer ${seen.isBuffer})`);
  console.log(`${mode}, back to the parent: Buffer ${Buffer.isBuffer(back)}`,
    back.constructor.name);
  const big = await ask(mode, { big: 1n });
  console.log(`${mode} with a BigInt:`,
    typeof big === "string" ? big : big.kinds["big"]);
}
