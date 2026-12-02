// file: examples/1.7/cancel-import.mts
import { sleep } from "./abortable.mts";

// A fake supplier API: each page takes ms (default 40) and honors the signal.
async function fetchPage(page: number, signal: AbortSignal, ms = 40): Promise<string> {
  signal.throwIfAborted(); // in an async function, the throw rejects the promise
  await sleep(ms, signal); // simulated latency, abortable
  return `page ${page}`;
}

async function importPages(signal: AbortSignal): Promise<void> {
  for (let page = 1; page <= 5; page += 1) {
    console.log(await fetchPage(page, signal)); // the signal is passed down
  }
}

async function main(): Promise<void> {
  const user = new AbortController();
  setTimeout(() => user.abort(), 100); // the user presses Stop at 100 ms
  try {
    await importPages(user.signal);
  } catch (error: unknown) {
    console.log(`stopped: ${String(error)}`);
  }

  // A per-call timeout: aborts when the user stops OR after 60 ms, first wins.
  const user2 = new AbortController();
  const callSignal = AbortSignal.any([user2.signal, AbortSignal.timeout(60)]);
  try {
    await fetchPage(6, callSignal, 100); // a slow page: 100 ms
  } catch (error: unknown) {
    console.log(`slow page: ${String(error)}`);
  }
}

main();
