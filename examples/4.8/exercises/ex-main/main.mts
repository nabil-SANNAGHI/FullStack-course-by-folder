// file: examples/4.8/exercises/ex-main/main.mts
// Exercise 6 (Sections 4.8.3, 4.8.10): run a program's `main` and turn its failure into
// an exit code. If `main` throws or rejects (any value): log it ONCE with
// `logger.error("main failed", { error })`, wait for `logger.flush()`, and set
// `process.exitCode`: 2 for a ConfigError, 1 for anything else. Do not call
// `process.exit` (it would cut off the timers and the writes still pending, Section
// 4.8.10) and do not throw. If `main` succeeds, log nothing and leave the code alone.
// Today a failure escapes as an unhandled rejection. Fix it.
export class ConfigError extends Error {
  readonly names: readonly string[];
  constructor(names: readonly string[]) {
    super(`invalid configuration: ${names.join(", ")}`);
    this.name = "ConfigError";
    this.names = names;
  }
}

export interface MainLogger {
  error(msg: string, fields?: Record<string, unknown>): void;
  flush(): Promise<void>;
}

export interface RunOptions {
  readonly logger: MainLogger;
}

export async function runMain(
  main: () => void | Promise<void>,
  options: RunOptions,
): Promise<void> {
  void options;
  await main();
}
