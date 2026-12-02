// file: examples/1.7/abort-what-ifs.mts
import { sleep } from "./abortable.mts";

async function main(): Promise<void> {
  // fetch: the built-in HTTP client (Chapter 4.7); this signal is already aborted
  try {
    await fetch("http://localhost:9/orders", { signal: AbortSignal.abort() });
  } catch (error: unknown) {
    console.log(`fetch: ${String(error)}`);
  }
  // An already-aborted signal: sleep rejects without starting its timer.
  try {
    await sleep(1000, AbortSignal.abort(new Error("stopped before start")));
  } catch (error: unknown) {
    console.log(`sleep: ${String(error)}`);
  }
  // any(): both inputs aborted; the first one's reason is kept.
  const first = AbortSignal.abort(new Error("first"));
  const second = AbortSignal.abort(new Error("second"));
  console.log(`any: ${String(AbortSignal.any([first, second]).reason)}`);
}

main();
