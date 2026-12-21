// file: examples/4.4/solutions/ex-ndjson/ndjson.mts
import { Readable, Transform } from "node:stream";
import type { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

export interface Row {
  readonly id: string;
  readonly totalMinor: number;
}

export function toNdjson(): Transform {
  return new Transform({
    writableObjectMode: true, // objects in; the readable side stays text
    transform(row: Row, _encoding, callback) {
      callback(null, `${JSON.stringify(row)}\n`);
    },
  });
}

export async function exportNdjson(rows: Iterable<Row>, sink: Writable): Promise<void> {
  await pipeline(Readable.from(rows), toNdjson(), sink);
}
