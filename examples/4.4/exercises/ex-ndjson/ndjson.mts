// file: examples/4.4/exercises/ex-ndjson/ndjson.mts
// Exercise 4 (Sections 4.4.6 and 4.4.10): the export as NDJSON, one JSON object per
// line. toNdjson takes objects in and gives text out; exportNdjson connects the parts.
import { Readable, Transform } from "node:stream";
import type { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

export interface Row {
  readonly id: string;
  readonly totalMinor: number;
}

export function toNdjson(): Transform {
  return new Transform({
    transform(row: Row, _encoding, callback) {
      callback(null, JSON.stringify(row));
    },
  });
}

export async function exportNdjson(rows: Iterable<Row>, sink: Writable): Promise<void> {
  await pipeline(Readable.from(rows), toNdjson(), sink);
}
