// file: examples/4.7/request-context.mts
// The same names as acme-orders/server/src/context/request-context.mts (Section 4.6.11),
// cut to what this section uses, so the examples import nothing from acme-orders.
import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  readonly requestId: string;
  readonly tenantId: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function withContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(Object.freeze({ ...context }), fn);
}

export function getContext(): RequestContext | undefined {
  return storage.getStore();
}

export function bindContext<F extends (...args: never[]) => unknown>(fn: F): F {
  return AsyncLocalStorage.bind(fn);
}
