// file: examples/4.4/exercises/ex-sink/sink.mts
// Exercise 3 (Sections 4.4.4 and 4.4.7): a Writable that counts what an export sends.
// After the stream finishes, stats must hold rows (lines minus the header), bytes, and
// closed: true, set in final() (called after the last write, before 'finish').
import { Writable } from "node:stream";

export interface SinkStats {
  rows: number;
  bytes: number;
  closed: boolean;
}

export function countingSink(): { sink: Writable; stats: SinkStats } {
  const stats: SinkStats = { rows: 0, bytes: 0, closed: false };
  const sink = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      stats.rows += 1; // wrong: a chunk is a batch of rows, not one row
      stats.bytes += chunk.length;
      callback();
    },
  });
  return { sink, stats };
}
