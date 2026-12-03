// file: examples/1.7/clinic-listeners.mts
import { getEventListeners } from "node:events";
import { sleep } from "./abortable.mts";

// broken: the listener is removed only when it fires ({ once: true }); a wait that
// ends normally leaves it on the signal
function leakySleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function main(): Promise<void> {
  const leaky = new AbortController(); // one signal for a long job, e.g. a whole import
  for (let page = 1; page <= 12; page += 1) await leakySleep(1, leaky.signal);
  console.log("leaky abort listeners:", getEventListeners(leaky.signal, "abort").length);

  const fixed = new AbortController();
  for (let page = 1; page <= 12; page += 1) await sleep(1, fixed.signal); // removes it
  console.log("fixed abort listeners:", getEventListeners(fixed.signal, "abort").length);
}

main();
