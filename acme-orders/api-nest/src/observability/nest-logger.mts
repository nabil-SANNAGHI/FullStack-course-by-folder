// file: acme-orders/api-nest/src/observability/nest-logger.mts
// The Nest LoggerService over the Part 04 logger (Section 5.10.2): what Nest's own
// classes and every `new Logger("Name")` in the app write goes through the same JSON
// lines, the same redaction and the same request id as the rest of the service.
import { Inject, Injectable } from "@nestjs/common";
import type { LoggerService } from "@nestjs/common";
import type { Fields, Logger } from "../../../server/src/log/logger.mts";
import { LOGGER } from "../tokens.mts";

// The classes that narrate Nest's boot: one line per route would fill a production log,
// so what they say is a debug line, visible with LOG_LEVEL=debug.
const BOOT_CONTEXTS: ReadonlySet<string> = new Set([
  "NestFactory", "InstanceLoader", "RoutesResolver", "RouterExplorer", "NestApplication",
]);
const LOOKS_LIKE_STACK = /\n\s+at /;

// Nest calls (message, ...params): the last string is the context; a string before it
// that looks like a stack is the stack; anything else is a structured value.
export function split(params: readonly unknown[]): {
  readonly context: string | undefined;
  readonly stack: string | undefined;
  readonly values: readonly unknown[];
} {
  const strings = params.filter((p): p is string => typeof p === "string");
  const values = params.filter((p) => typeof p !== "string");
  const only = strings.length === 1 ? strings[0] : undefined;
  if (only !== undefined && LOOKS_LIKE_STACK.test(only)) {
    return { context: undefined, stack: only, values };
  }
  if (strings.length >= 2) {
    return { context: strings.at(-1), stack: strings.at(-2), values };
  }
  return { context: only, stack: undefined, values };
}

@Injectable()
export class NestLogger implements LoggerService {
  readonly logger: Logger;

  constructor(@Inject(LOGGER) logger: Logger) {
    this.logger = logger;
  }

  log(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    const level = context !== undefined && BOOT_CONTEXTS.has(context) ? "debug" : "info";
    this.write(level, message, context, values);
  }

  error(message: unknown, ...params: unknown[]): void {
    const { context, stack, values } = split(params);
    this.write("error", message, context, values, stack === undefined ? {} : { stack });
  }

  warn(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    this.write("warn", message, context, values);
  }

  debug(message: unknown, ...params: unknown[]): void {
    const { context, values } = split(params);
    this.write("debug", message, context, values);
  }

  verbose(message: unknown, ...params: unknown[]): void {
    this.debug(message, ...params);
  }

  fatal(message: unknown, ...params: unknown[]): void {
    const { context, stack, values } = split(params);
    const extra: Fields = stack === undefined ? { fatal: true } : { fatal: true, stack };
    this.write("error", message, context, values, extra);
  }

  private write(
    level: "debug" | "info" | "warn" | "error",
    message: unknown,
    context: string | undefined,
    values: readonly unknown[],
    extra: Fields = {},
  ): void {
    const fields: Fields = { ...extra };
    if (context !== undefined) fields["context"] = context;
    if (values.length > 0) fields["params"] = values;
    if (Error.isError(message)) {
      fields["err"] = message;
      this.logger[level](message.message, fields);
    } else if (typeof message === "string") {
      this.logger[level](message, fields);
    } else {
      fields["message"] = message;
      this.logger[level]("(object)", fields);
    }
  }
}
