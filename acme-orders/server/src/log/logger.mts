// file: acme-orders/server/src/log/logger.mts
// The server's logger (Sections 4.8.5 to 4.8.7): one JSON line per event, written to an
// injected sink, with the request id from the context and secrets redacted by key.
import { getContext } from "../context/request-context.mts";

export const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;
export type Level = keyof typeof LEVELS;
export type Fields = Record<string, unknown>;
// A sink may return a promise: flush() waits for it (Chapter 4.11 calls flush()).
export type Sink = (line: string) => void | Promise<void>;

export interface Logger {
  debug(msg: string, fields?: Fields): void;
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
  child(fields: Fields): Logger;
  isLevelEnabled(level: Level): boolean;
  flush(): Promise<void>;
}

export interface LoggerOptions {
  readonly sink: Sink;
  readonly level?: Level;
  readonly clock?: () => Date;
  readonly base?: Fields;
}

const DENY = /authorization|cookie|password|secret|token|api[-_]?key/i;

// An Error stringifies to {} (Section 4.8.4): copy what a reader needs, and walk
// `cause` for three levels.
export function serializeError(error: Error, depth = 3): Fields {
  const out: Fields = { name: error.name, message: error.message };
  if ("code" in error) out.code = error.code;
  if (error.stack !== undefined) out.stack = error.stack;
  if (Error.isError(error.cause) && depth > 1) {
    out.cause = serializeError(error.cause, depth - 1);
  }
  return out;
}

// A copy of `value` in which a denied key keeps its name and loses its value, at any
// depth. A deny-list fails open: a secret under an innocent key is not seen.
export function redact(value: unknown, depth = 6, seen = new WeakSet<object>()): unknown {
  if (Error.isError(value)) return redact(serializeError(value), depth, seen);
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value)) return "[circular]";
  if (depth === 0) return "[depth]";
  if ("toJSON" in value && typeof value.toJSON === "function") {
    return redact((value.toJSON as () => unknown)(), depth - 1, seen); // a Date
  }
  seen.add(value);
  const copy = Array.isArray(value)
    ? value.map((item) => redact(item, depth - 1, seen))
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          DENY.test(key) ? "[redacted]" : redact(item, depth - 1, seen),
        ]),
      );
  seen.delete(value); // only an ancestor is a cycle; a shared object is not
  return copy;
}

export function createLogger(options: LoggerOptions): Logger {
  return build(options, options.base ?? {}, new Set());
}

// `pending` holds the promises of sink writes not yet finished; a child shares it.
function build(
  options: LoggerOptions,
  base: Fields,
  pending: Set<Promise<void>>,
): Logger {
  const { sink, level = "info", clock = () => new Date() } = options;
  const enabled = (l: Level): boolean => LEVELS[l] >= LEVELS[level];

  function deliver(line: string): void {
    try {
      const result = sink(line);
      if (result === undefined) return;
      const settled: Promise<void> = result
        .catch(() => {})
        .finally(() => pending.delete(settled));
      pending.add(settled);
    } catch {
      // a broken sink must not break the request
    }
  }

  function write(l: Level, msg: string, fields: Fields = {}): void {
    if (!enabled(l)) return; // dropped before any field is read
    const head = { time: clock().toISOString(), level: l, msg };
    let line: string;
    try {
      const requestId = getContext()?.requestId;
      const ids = requestId === undefined ? {} : { requestId };
      const extra = redact({ ...base, ...fields }) as Fields;
      line = JSON.stringify({ ...head, ...extra, ...ids, ...head }); // head, then ids win
    } catch {
      // never throw from a logger: write a fallback line instead
      line = JSON.stringify({ ...head, level: "error", logError: "unserializable" });
    }
    deliver(line);
  }

  return {
    debug: (msg, fields) => write("debug", msg, fields),
    info: (msg, fields) => write("info", msg, fields),
    warn: (msg, fields) => write("warn", msg, fields),
    error: (msg, fields) => write("error", msg, fields),
    child: (fields) => build(options, { ...base, ...fields }, pending),
    isLevelEnabled: enabled,
    async flush() {
      while (pending.size > 0) await Promise.all([...pending]);
    },
  };
}

// Less than process.stdout, so a test can hand the sink a plain object.
export interface TextOut {
  write(text: string, done: () => void): unknown;
}

// One line, then a newline; the promise settles when the stream has taken the bytes.
export function stdoutSink(out: TextOut = process.stdout): Sink {
  return (line) =>
    new Promise<void>((resolve) => {
      out.write(`${line}\n`, () => resolve());
    });
}

export const silentLogger: Logger = createLogger({ sink: () => {} });
