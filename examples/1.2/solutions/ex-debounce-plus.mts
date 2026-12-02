// file: examples/1.2/solutions/ex-debounce-plus.mts
// Starts from examples/1.2/exercises/ex-debounce-plus.mts. The wrapper is now an object,
// so it can carry cancel and flush next to call.
export interface Debounced {
  call(query: string): void; // restart the wait; remember the latest query
  cancel(): void; // drop the pending call, if any
  flush(): void; // run the pending call now, if any
}

export function debounce(fn: (query: string) => void, waitMs: number): Debounced {
  let timer: NodeJS.Timeout | undefined; // NodeJS.Timeout: Section 1.2.7
  let pending = false; // true while a call waits for its quiet period
  let lastQuery = "";

  function run(): void {
    pending = false; // cleared first, so a second flush finds nothing to run
    fn(lastQuery);
  }

  return {
    call(query) {
      lastQuery = query;
      pending = true;
      clearTimeout(timer);
      timer = setTimeout(run, waitMs);
    },
    cancel() {
      clearTimeout(timer);
      pending = false;
    },
    flush() {
      clearTimeout(timer);
      if (pending) {
        run();
      }
    },
  };
}
