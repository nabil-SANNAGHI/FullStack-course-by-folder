// file: examples/4.4/solutions/ex-sink/sink.mts
import { Writable } from "node:stream";

export interface SinkStats {
  rows: number;
  bytes: number;
  closed: boolean;
}

export function countingSink(): { sink: Writable; stats: SinkStats } {
  const stats: SinkStats = { rows: 0, bytes: 0, closed: false };
  let lines = 0;
  const sink = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      stats.bytes += chunk.length;
      for (const byte of chunk) if (byte === 0x0a) lines += 1;
      callback();
    },
    final(callback) {
      stats.rows = Math.max(0, lines - 1); // the first line is the header
      stats.closed = true;
      callback();
    },
  });
  return { sink, stats };
}
