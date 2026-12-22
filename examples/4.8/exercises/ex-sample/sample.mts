// file: examples/4.8/exercises/ex-sample/sample.mts
// Exercise 3 (Sections 4.8.5, 4.8.9): a logger that keeps one in `everyN` of the
// `debug` and `info` lines, counted together starting with the first, and drops the
// rest. A `warn` or `error` line is never dropped. The next line that is written, of
// any level, carries the number of lines dropped since the last write in a field
// `dropped`; with nothing dropped the field is absent. `everyN` must be an integer of
// at least 1, or the function throws a RangeError. Today every line is written.
export type Fields = Record<string, unknown>;

export interface Logger {
  debug(msg: string, fields?: Fields): void;
  info(msg: string, fields?: Fields): void;
  warn(msg: string, fields?: Fields): void;
  error(msg: string, fields?: Fields): void;
}

export function sampledLogger(logger: Logger, everyN: number): Logger {
  void everyN;
  return logger;
}
