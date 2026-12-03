// file: examples/1.7/abortable.mts
// An abortable wait, shared by Section 1.7.5's examples. This module prints nothing.

// Resolves after ms, or rejects with signal.reason as soon as the signal aborts.
export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason); // aborted before we started: fail at once
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer); // stop the pending wait
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort); // same function reference
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
