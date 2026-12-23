// file: examples/4.8/exercises/ex-bounded/bounded.mts
// Exercise 5 (Section 4.8.9, the drop policy): wrap a sink so that a stalled one cannot
// grow memory without end. A line is JSON text with a `level`. Rules:
//  1. An idle sink (nothing in flight) gets the line at once, whatever its size. While
//     a write is in flight (the sink returned a promise not yet settled), lines wait in
//     a queue, in order. The queue holds at most `maxBytes` bytes of UTF-8 text; the
//     line in flight is not counted.
//  2. A debug or info line that does not fit is dropped. So is a line with no readable
//     level: treat it as info.
//  3. A warn or error line that does not fit pushes out the OLDEST queued debug or info
//     lines until it fits. If it still does not fit, it is dropped.
//  4. Each dropped line is counted. When the queue has emptied after a write and the
//     count is above 0, send one summary line to the sink and reset the count:
//     {"level":"warn","msg":"log lines dropped","dropped":<count>}
//  5. A sink that throws or whose promise rejects does not stop the queue.
// Today every line goes straight to the sink. Fix it.
export type Sink = (line: string) => void | Promise<void>;

export interface BoundedOptions {
  readonly maxBytes: number;
}

export function boundedSink(sink: Sink, options: BoundedOptions): Sink {
  void options;
  return sink;
}
