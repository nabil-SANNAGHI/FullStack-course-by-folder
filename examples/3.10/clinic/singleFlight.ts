// file: examples/3.10/clinic/singleFlight.ts
// Concurrent callers share one in-flight promise; a call after it settles (resolved or
// rejected) runs `run` again.
export function singleFlight<T>(run: () => Promise<T>): () => Promise<T> {
  let inFlight: Promise<T> | undefined;
  return () => {
    inFlight ??= run().finally(() => {
      inFlight = undefined;
    });
    return inFlight;
  };
}
