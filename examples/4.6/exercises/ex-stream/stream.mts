// file: examples/4.6/exercises/ex-stream/stream.mts
// Exercise 5 (Section 4.6.5): turn the `name` events of an emitter into an object-mode
// Readable. When the stream's buffer is full the source must be paused (the source has
// pause() and resume(), the contract events.on's water marks use); an abort destroys
// the stream with an AbortError; the optional `end` event ends it. Today every event is
// pushed at once and the buffer grows without bound.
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
  const stream = new Readable({
    objectMode: true,
    highWaterMark: options.highWaterMark ?? 16,
    read() {},
  });
  emitter.on(name, (value: unknown) => stream.push(value));
  if (options.end !== undefined) emitter.once(options.end, () => stream.push(null));
  return stream;
}
