// file: examples/5.9/solutions/ex-deadline/deadline.mts
// Solution of examples/5.9/exercises/ex-deadline/deadline.mts: a handler that refuses
// a message whose deadline has passed (Sections 5.9.4 and 5.9.6).
export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "CodedError";
    this.code = code;
  }
}

export interface Message<P> {
  readonly meta?: { readonly expiresAt?: unknown };
  readonly payload: P;
}

export function withDeadline<P, R>(
  handler: (payload: P, remainingMs: number) => Promise<R>,
  now: () => number,
): (message: Message<P>) => Promise<R> {
  return async (message) => {
    const expiresAt = message.meta?.expiresAt;
    if (expiresAt === undefined) return handler(message.payload, Infinity);
    if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) {
      throw new CodedError("INVALID_INPUT", "expiresAt must be a finite number");
    }
    const remaining = expiresAt - now(); // the clock is read once
    if (remaining <= 0) {
      throw new CodedError("DEADLINE_EXCEEDED", "the message expired before it was read");
    }
    return handler(message.payload, remaining);
  };
}
