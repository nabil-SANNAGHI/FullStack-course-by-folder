// file: examples/4.6/exercises/ex-logger/logger.mts
// Exercise 6 (Sections 4.6.7 and 4.6.10): a request log. makeLogger(sink) returns
// log(message, fields): one JSON line to the sink, carrying the requestId and tenantId
// of the lab's request context (none outside a request) and with every field named
// `token`, at any depth, replaced by "[redacted]". Today the line has neither.
import type { Sink } from "./sink.mts";

export type Log = (message: string, fields?: Record<string, unknown>) => void;

export function makeLogger(sink: Sink): Log {
  return (message, fields = {}) => {
    sink(JSON.stringify({ message, ...fields }));
  };
}
