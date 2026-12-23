// file: examples/4.8/solutions/ex-main/main.mts
// Solution to exercise 6 (Section 4.8.16): one `try`, one log line, the exit code set
// through `process.exitCode`, and a flush before the function returns.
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

export const EXIT_FAILURE = 1;
export const EXIT_CONFIG = 2; // invalid configuration (Section 4.5.10)

export async function runMain(
  main: () => void | Promise<void>,
  options: RunOptions,
): Promise<void> {
  const { logger } = options;
  try {
    await main(); // inside the try: a synchronous throw is caught too
  } catch (error) {
    logger.error("main failed", { error });
    process.exitCode = error instanceof ConfigError ? EXIT_CONFIG : EXIT_FAILURE;
    await logger.flush(); // the exit code is already set; the loop ends by itself
  }
}
