// file: examples/5.10/nest-logger-cut.mts
// A cut copy of two pieces (Section 5.10.2). The first is the Part 04 logger of
// acme-orders/server/src/log/logger.mts (Sections 4.8.5 to 4.8.7) without `child`,
// `flush` and the request id: one JSON line per event, a level, a deny-list redaction.
// The second is the lab's `NestLogger`, a `LoggerService` over it; Lab A (Section
// 5.10.11) adds `@Injectable()` and the `LOGGER` token; its `split` tests the same cases
// in a different order.
import type { LoggerService } from "@nestjs/common";

export type Level = "debug" | "info" | "warn" | "error";
export type Fields = Record<string, unknown>;
export interface PartLogger {
  readonly write: (level: Level, msg: string, fields: Fields) => void;
}

const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const DENY = /authorization|cookie|password|secret|token|api[-_]?key/i;

function redact(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(redact);
  return Object.fromEntries(Object.entries(value).map(([key, item]) =>
    [key, DENY.test(key) ? "[redacted]" : redact(item)]));
}

export function createPartLogger(
  sink: (line: string) => void, level: Level,
): PartLogger {
  return {
    write(l, msg, fields) {
      if (ORDER[l] < ORDER[level]) return;
      sink(JSON.stringify({ level: l, msg, ...(redact(fields) as Fields) }));
    },
  };
}

// The classes that narrate Nest's boot: one line per route would fill a production
// log, so what they say is a debug line.
const BOOT = new Set(["NestFactory", "InstanceLoader", "RoutesResolver",
  "RouterExplorer", "NestApplication"]);
const STACK = /\n\s+at /;

// Nest calls (message, ...params): the last string is the context, a string before
// it that looks like a stack is the stack, anything else is a structured value.
export function split(params: readonly unknown[]): {
  context: string | undefined; stack: string | undefined; values: unknown[];
} {
  const strings = params.filter((p): p is string => typeof p === "string");
  const values = params.filter((p) => typeof p !== "string");
  if (strings.length >= 2) {
    return { context: strings.at(-1), stack: strings.at(-2), values };
  }
  const only = strings[0];
  if (only !== undefined && STACK.test(only)) {
    return { context: undefined, stack: only, values };
  }
  return { context: only, stack: undefined, values };
}

export class NestLogger implements LoggerService {
  readonly logger: PartLogger;
  constructor(logger: PartLogger) { this.logger = logger; }

  log(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    const boot = context !== undefined && BOOT.has(context);
    this.emit(boot ? "debug" : "info", message, context, values, {});
  }
  error(message: unknown, ...params: unknown[]): void {
    const { context, stack, values } = split(params);
    this.emit("error", message, context, values, { stack });
  }
  warn(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    this.emit("warn", message, context, values, {});
  }
  debug(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    this.emit("debug", message, context, values, {});
  }
  verbose(message: unknown, ...params: unknown[]): void {
    this.debug(message, ...params);
  }
  fatal(message: unknown, ...params: unknown[]): void {
    const { context, stack, values } = split(params);
    this.emit("error", message, context, values, { stack, fatal: true });
  }

  private emit(
    level: Level, message: unknown, context: string | undefined,
    values: unknown[], extra: Fields,
  ): void {
    const fields: Fields = { context, ...extra };
    if (values.length > 0) fields["params"] = values;
    if (typeof message === "string") this.logger.write(level, message, fields);
    else this.logger.write(level, "(object)", { ...fields, message });
  }
}
