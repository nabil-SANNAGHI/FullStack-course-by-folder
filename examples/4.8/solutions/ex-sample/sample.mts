// file: examples/4.8/solutions/ex-sample/sample.mts
// Solution to exercise 3 (Section 4.8.16): one counter shared by debug and info, one
// count of drops that the next written line carries and then resets.
export type Fields = Record<string, unknown>;

export interface Logger {
  debug(msg: string, fields?: Fields): void;
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
}

type Level = "debug" | "info" | "warn" | "error";

export function sampledLogger(logger: Logger, everyN: number): Logger {
  if (!Number.isInteger(everyN) || everyN < 1) {
    throw new RangeError("everyN must be an integer of at least 1");
  }
  let seen = 0; // debug and info lines so far
  let dropped = 0; // dropped since the last line written

  function write(level: Level, msg: string, fields: Fields = {}): void {
    logger[level](msg, dropped > 0 ? { ...fields, dropped } : fields);
    dropped = 0;
  }
  function sample(level: "debug" | "info") {
    return (msg: string, fields?: Fields): void => {
      const keep = seen % everyN === 0;
      seen += 1;
      if (keep) write(level, msg, fields);
      else dropped += 1;
    };
  }
  return {
    debug: sample("debug"),
    info: sample("info"),
    warn: (msg, fields) => write("warn", msg, fields),
    error: (msg, fields) => write("error", msg, fields),
  };
}
