// file: examples/4.6/solutions/ex-logger/logger.mts
// Exercise 6 (Sections 4.6.7 and 4.6.10): read the context at the moment of the call,
// copy the fields with `token` replaced at every depth, write one JSON line.
import { getContext } from
  "../../../../acme-orders/server/src/context/request-context.mts";
import type { Sink } from "./sink.mts";

export type Log = (message: string, fields?: Record<string, unknown>) => void;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (typeof value !== "object" || value === null) return value;
  const copy: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    copy[key] = key === "token" ? "[redacted]" : redact(inner);
  }
  return copy;
}

export function makeLogger(sink: Sink): Log {
  return (message, fields = {}) => {
    const context = getContext();
    const line = {
      message,
      ...(redact(fields) as Record<string, unknown>),
      ...(context && { requestId: context.requestId, tenantId: context.tenantId }),
    };
    sink(JSON.stringify(line));
  };
}
