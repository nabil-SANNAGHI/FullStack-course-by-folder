// file: examples/4.7/exercises/ex-fetch/fetch-json.mts
// Exercise 3 (Sections 4.7.8 and 4.7.9): fetch JSON with a deadline and a caller's
// signal. Every failure the network or the clock causes becomes one NetworkError
// with a `code` (REFUSED, RESET, TIMEOUT, HTTP) and a `retryable` flag (a 5xx and the
// first three yes, a 4xx no). If the caller's own signal aborted, rethrow the
// original error: leaving is not a failure. Today the raw errors escape. Fix it.
export type NetworkCode = "REFUSED" | "RESET" | "TIMEOUT" | "HTTP" | "OTHER";

export class NetworkError extends Error {
  readonly code: NetworkCode;
  readonly retryable: boolean;
  constructor(code: NetworkCode, retryable: boolean, cause: unknown) {
    super(`network failure: ${code}`, { cause });
    this.name = "NetworkError";
    this.code = code;
    this.retryable = retryable;
  }
}

export interface FetchJsonOptions {
  readonly timeoutMs: number;
  readonly signal?: AbortSignal;
}

export async function fetchJson(
  url: string,
  options: FetchJsonOptions,
): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(options.timeoutMs) });
  return res.json();
}
