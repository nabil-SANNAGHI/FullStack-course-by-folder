// file: examples/4.7/solutions/ex-fetch/fetch-json.mts
// Exercise 3 (Sections 4.7.8 and 4.7.9): two error shapes (a `TimeoutError` and a
// `TypeError` whose `cause.code` names the failure) become one NetworkError.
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

function classify(error: unknown): NetworkError {
  const failure = error as { name?: string; cause?: { code?: string } };
  if (failure.name === "TimeoutError") return new NetworkError("TIMEOUT", true, error);
  const code = failure.cause?.code;
  if (code === "ECONNREFUSED") return new NetworkError("REFUSED", true, error);
  if (code === "UND_ERR_SOCKET" || code === "ECONNRESET") {
    return new NetworkError("RESET", true, error);
  }
  return new NetworkError("OTHER", false, error);
}

export async function fetchJson(
  url: string,
  options: FetchJsonOptions,
): Promise<unknown> {
  const deadline = AbortSignal.timeout(options.timeoutMs);
  const caller = options.signal;
  const signal = caller === undefined ? deadline : AbortSignal.any([deadline, caller]);
  try {
    const res = await fetch(url, { signal });
    const text = await res.text(); // always read to the end (Section 4.7.7)
    if (!res.ok) throw new NetworkError("HTTP", res.status >= 500, res.status);
    return JSON.parse(text);
  } catch (error) {
    if (caller?.aborted === true || error instanceof NetworkError) throw error;
    throw classify(error);
  }
}
