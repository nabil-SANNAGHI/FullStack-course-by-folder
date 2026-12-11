// file: examples/3.7/solutions/ex-stream.mts
export type Timers = {
  setInterval(run: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
};

export const realTimers: Timers = {
  setInterval: (run, ms) => setInterval(run, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
};

export function tickStream(timers: Timers = realTimers): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let timer: unknown;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      let tick = 0;
      timer = timers.setInterval(() => {
        tick += 1;
        controller.enqueue(encoder.encode(`{"tick":${tick}}\n`));
      }, 300);
    },
    cancel() {
      // Called when the consumer leaves: stop the producer.
      timers.clearInterval(timer);
    },
  });
}
