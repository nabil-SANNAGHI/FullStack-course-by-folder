// file: examples/4.8/log.mts
// A small prototype of the lab logger API (the lab version is Section 4.8.11).
export type Level = "debug" | "info" | "warn" | "error";
export type Fields = Record<string, unknown>;
export type Sink = (line: string) => void;

const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

// An Error stringifies to {}; copy the fields we need, and walk `cause` up to `depth`.
export function serializeError(error: Error, depth = 3): Fields {
  const out: Fields = { name: error.name, message: error.message };
  if ("code" in error) out.code = error.code;
  if (depth > 1 && Error.isError(error.cause)) {
    out.cause = serializeError(error.cause, depth - 1);
  }
  return out;
}

export interface Logger {
  debug(msg: string, fields?: Fields): void;
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
  child(fields: Fields): Logger;
  isLevelEnabled(level: Level): boolean;
}

export interface LoggerOptions {
  readonly sink: Sink; // injected: a test passes an array's push
  readonly level?: Level;
  readonly clock?: () => Date;
  readonly base?: Fields;
}

export function createLogger(options: LoggerOptions): Logger {
  const { sink, level = "info", clock = () => new Date(), base = {} } = options;
  const enabled = (l: Level): boolean => ORDER[l] >= ORDER[level];

  const write = (l: Level, msg: string, fields: Fields = {}): void => {
    if (!enabled(l)) return; // dropped before any field is read
    const row: Fields = { time: clock().toISOString(), level: l, msg, ...base };
    for (const [key, value] of Object.entries(fields)) {
      row[key] = Error.isError(value) ? serializeError(value) : value;
    }
    let line: string;
    try {
      line = JSON.stringify(row);
    } catch {
      // never throw from a logger: write a fallback line instead
      const logError = "unserializable";
      line = JSON.stringify({ time: row.time, level: "error", msg, logError });
    }
    try { sink(line); } catch { /* a broken sink must not break the request */ }
  };

  return {
    debug: (m, f) => write("debug", m, f),
    info: (m, f) => write("info", m, f),
    warn: (m, f) => write("warn", m, f),
    error: (m, f) => write("error", m, f),
    child: (fields) => createLogger({ ...options, base: { ...base, ...fields } }),
    isLevelEnabled: enabled,
  };
}
