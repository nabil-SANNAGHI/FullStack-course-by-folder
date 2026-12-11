// file: examples/3.7/exercises/ex-stream.mts
// Starter for the exercise "Independent: a clean cancel" (Section 3.7.13).
export type Timers = {
  setInterval(run: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
};

export const realTimers: Timers = {
  setInterval: (run, ms) => setInterval(run, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
};

// One NDJSON line per tick: {"tick":1}, {"tick":2}, ... until the client leaves.
// Bug: when the client leaves, nothing stops the timer.
export function tickStream(timers: Timers = realTimers): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      let tick = 0;
      timers.setInterval(() => {
        tick += 1;
        controller.enqueue(encoder.encode(`{"tick":${tick}}\n`));
      }, 300);
    },
  });
}
