// file: acme-orders/server/src/http/api-client.mts
// A client for the order server on the global fetch (Section 4.7.8): one deadline per
// try, the caller's cancel signal, the request id from the context, retry on failure.
import { AppError, ValidationError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { retry } from "#lib/retry.mts";
import { getContext } from "../context/request-context.mts";

export interface ApiClientOptions {
  readonly baseUrl: string;
  readonly timeoutMs: number; // the deadline of ONE try, not of all tries
  readonly attempts?: number; // the most tries, the first included (default 3)
  readonly baseDelayMs?: number; // the first wait between tries (default 100)
}

export interface ApiClient {
  getOrder(ref: string, signal?: AbortSignal): Promise<SupplierOrder | undefined>;
  putOrder(order: SupplierOrder, signal?: AbortSignal): Promise<void>;
}

// A failure that may pass: the network, a timeout, a 5xx (Section 4.7.9).
function unavailable(message: string, cause: unknown): AppError {
  return new AppError("SUPPLIER_UNAVAILABLE", message, { cause, retryable: true });
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const { baseUrl, timeoutMs, attempts = 3, baseDelayMs = 100 } = options;

  // One try. The reply is always read to its end, so the connection goes back to
  // the pool (Section 4.7.7); a status of 400 and up becomes an error.
  async function send(
    path: string,
    init: RequestInit,
    caller?: AbortSignal,
  ): Promise<string | undefined> {
    const deadline = AbortSignal.timeout(timeoutMs); // a new clock for each try
    const signal = caller === undefined ? deadline : AbortSignal.any([deadline, caller]);
    const headers = new Headers(init.headers);
    const requestId = getContext()?.requestId;
    if (requestId !== undefined) headers.set("x-request-id", requestId);
    let res: Response;
    try {
      res = await fetch(new URL(path, baseUrl), { ...init, headers, signal });
    } catch (error) {
      if (caller?.aborted === true) throw error; // the caller left: not a failure
      throw unavailable(`could not reach ${baseUrl}`, error);
    }
    try {
      const text = await res.text(); // a deadline during the body rejects here
      if (res.status === 404) return undefined;
      if (res.status >= 500) throw unavailable(`server answered ${res.status}`, text);
      if (res.status >= 400) throw new ValidationError(`server answered ${res.status}`);
      return text;
    } catch (error) {
      if (error instanceof AppError || caller?.aborted === true) throw error;
      throw unavailable("the reply did not arrive", error);
    }
  }

  // Only a retryable AppError is tried again; anything else passes through (1.7.6).
  function withRetry<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    return retry(task, { attempts, baseDelayMs, maxDelayMs: 1_000, signal });
  }

  return {
    async getOrder(ref, signal) {
      const path = `/orders/${encodeURIComponent(ref)}`;
      const text = await withRetry(() => send(path, {}, signal), signal);
      return text === undefined ? undefined : (JSON.parse(text) as SupplierOrder);
    },
    async putOrder(order, signal) {
      // Safe to repeat: the store keeps the last order for a ref (Section 4.5.12).
      const init = {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(order),
      };
      await withRetry(() => send("/orders", init, signal), signal);
    },
  };
}
