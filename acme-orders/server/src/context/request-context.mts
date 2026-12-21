// file: acme-orders/server/src/context/request-context.mts
// The request context: who is calling and for which tenant, visible to every function
// the request reaches without passing it along (Sections 4.6.7 to 4.6.10).
import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  readonly requestId: string;
  readonly tenantId: string;
}

export class MissingContextError extends Error {
  constructor() {
    super("no request context: call this inside withContext");
    this.name = "MissingContextError";
  }
}

const storage = new AsyncLocalStorage<RequestContext>();

// run, not enterWith: the context ends when fn's call ends. The stored value is a
// frozen copy, so neither the caller nor a callee can change what others read.
export function withContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(Object.freeze({ ...context }), fn);
}

export function getContext(): RequestContext | undefined {
  return storage.getStore();
}

export function requireContext(): RequestContext {
  const context = storage.getStore();
  if (context === undefined) throw new MissingContextError();
  return context;
}

// A function that runs later, from a queue or a listener, with the context of the
// moment bindContext was called instead of the context of whoever runs it.
export function bindContext<F extends (...args: never[]) => unknown>(fn: F): F {
  return AsyncLocalStorage.bind(fn);
}
