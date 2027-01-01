// file: examples/5.9/solutions/ex-version/envelope.mts
// Solution of examples/5.9/exercises/ex-version/envelope.mts: `open` of Section 5.9.6
// with a version in the meta.
export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "CodedError";
    this.code = code;
  }
}

export interface Opened {
  readonly tenant: string;
  readonly requestId: string;
  readonly payload: unknown;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// The one version this receiver reads. A sender from before versions sends no `v`.
export const VERSION = 1;

export function openEnvelope(message: unknown): Opened {
  if (!isObject(message)) {
    throw new CodedError("INVALID_INPUT", "the message is not an envelope");
  }
  const meta = isObject(message["meta"]) ? message["meta"] : {};
  const version = meta["v"] === undefined ? VERSION : meta["v"];
  if (version !== VERSION) {
    // the sender's value is not echoed: it is the sender's text
    throw new CodedError("UNSUPPORTED_VERSION", `envelope version ${VERSION} only`);
  }
  const tenant = meta["tenant"];
  if (typeof tenant !== "string" || tenant === "") {
    throw new CodedError("NO_TENANT", "the message has no tenant");
  }
  const requestId = typeof meta["requestId"] === "string" ? meta["requestId"] : "none";
  return { tenant, requestId, payload: message["payload"] };
}
