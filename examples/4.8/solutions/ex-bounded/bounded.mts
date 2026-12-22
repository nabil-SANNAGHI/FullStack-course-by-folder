// file: examples/4.8/solutions/ex-bounded/bounded.mts
// Solution to exercise 5 (Section 4.8.16): a queue of lines with a byte count, a pump
// that hands the sink one line at a time, and a drop count sent as a summary when the
// queue is empty again.
export type Sink = (line: string) => void | Promise<void>;

export interface BoundedOptions {
  readonly maxBytes: number;
}

interface Queued {
  readonly line: string;
  readonly bytes: number;
  readonly low: boolean; // debug or info: may be dropped
}

function entry(line: string): Queued {
  let low = true; // no readable level counts as info
  try {
    const level: unknown = JSON.parse(line).level;
    low = level !== "warn" && level !== "error";
  } catch {
    // keep `low`
  }
  return { line, bytes: Buffer.byteLength(line), low };
}

export function boundedSink(sink: Sink, options: BoundedOptions): Sink {
  const { maxBytes } = options;
  const queue: Queued[] = [];
  let queued = 0; // bytes waiting, not counting the line in flight
  let dropped = 0;
  let busy = false;

  function next(): string | undefined {
    const head = queue.shift();
    if (head !== undefined) {
      queued -= head.bytes;
      return head.line;
    }
    if (dropped === 0) return undefined;
    const summary = JSON.stringify({ level: "warn", msg: "log lines dropped", dropped });
    dropped = 0;
    return summary;
  }

  function pump(): void {
    busy = true;
    for (let line = next(); line !== undefined; line = next()) {
      let result: void | Promise<void> = undefined;
      try {
        result = sink(line);
      } catch {
        // a broken sink must not stop the queue
      }
      if (result !== undefined) {
        result.catch(() => {}).then(pump); // settled or rejected: go on
        return; // busy stays true until the queue is empty
      }
    }
    busy = false;
  }

  // Drop the oldest queued debug or info line; false when there is none.
  function evict(): boolean {
    const i = queue.findIndex((q) => q.low);
    const [gone] = i < 0 ? [] : queue.splice(i, 1);
    if (gone === undefined) return false;
    queued -= gone.bytes;
    dropped += 1;
    return true;
  }

  function admit(item: Queued): void {
    // a warn or error pushes out debug and info lines, oldest first, until it fits
    while (!item.low && queued + item.bytes > maxBytes && evict()) {
      // evict() did the work
    }
    if (queued + item.bytes > maxBytes) {
      dropped += 1;
      return;
    }
    queue.push(item);
    queued += item.bytes;
  }

  return (line) => {
    const item = entry(line);
    if (busy) return admit(item); // a write is in flight: wait in the queue
    queue.push(item); // idle: straight out, whatever its size
    queued += item.bytes;
    pump();
  };
}
