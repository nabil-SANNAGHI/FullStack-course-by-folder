// file: examples/4.6/solutions/ex-stream/stream.mts
// Exercise 5 (Section 4.6.5): events.on with water marks pauses the source when its
// queue passes highWaterMark; Readable.from pulls from it only as fast as the stream's
// own buffer (the same highWaterMark) has room. The stream gets the signal too: an
// abort while nobody is reading would otherwise wait for the next read.
import { on } from "node:events";
import type { EventEmitter } from "node:events";
import { Readable } from "node:stream";

export interface StreamOptions {
  signal?: AbortSignal;
  highWaterMark?: number;
  end?: string;
}

export function eventsToStream(
  emitter: EventEmitter,
  name: string,
  options: StreamOptions = {},
): Readable {
  const highWaterMark = options.highWaterMark ?? 16;
  const events = on(emitter, name, {
    ...(options.signal ? { signal: options.signal } : {}),
    ...(options.end === undefined ? {} : { close: [options.end] }),
    highWaterMark,
    lowWaterMark: 1,
  });
  async function* values(): AsyncGenerator<unknown> {
    for await (const args of events) yield args[0];
  }
  return Readable.from(values(), {
    objectMode: true,
    highWaterMark,
    ...(options.signal ? { signal: options.signal } : {}),
  });
}
