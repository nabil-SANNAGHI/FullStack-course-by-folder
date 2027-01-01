// file: examples/5.9/exercises/ex-deadline/deadline.mts
// Exercise: a deadline in the envelope (Sections 5.9.4 and 5.9.6). Edit `withDeadline`
// until `node examples/5.9/exercises/ex-deadline/check-deadline.mts` passes.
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
  // TODO: `meta.expiresAt` is an epoch time in ms. Absent: no deadline, call the
  // handler with Infinity. Present but not a finite number: throw CodedError
  // "INVALID_INPUT". Read `now()` once. Expired (no time left, so `remaining <= 0`):
  // throw CodedError "DEADLINE_EXCEEDED" and do not call the handler. Otherwise call
  // `handler(payload, remaining)` and return what it returns.
  void now;
  return async (message) => handler(message.payload, Infinity);
}
