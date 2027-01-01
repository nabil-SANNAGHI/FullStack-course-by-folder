// file: examples/5.9/exercises/ex-version/envelope.mts
// Exercise: an envelope version (Section 5.9.6). Edit `openEnvelope` until
// `node examples/5.9/exercises/ex-version/check-version.mts` passes.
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
  // TODO: read `meta.v` before anything else. Absent (or undefined) means VERSION;
  // any other value (2, "1", null, NaN) throws CodedError("UNSUPPORTED_VERSION", ...)
  // and the message must not contain the sender's value. The tenant is checked only
  // after the version.
  const tenant = meta["tenant"];
  if (typeof tenant !== "string" || tenant === "") {
    throw new CodedError("NO_TENANT", "the message has no tenant");
  }
  const requestId = typeof meta["requestId"] === "string" ? meta["requestId"] : "none";
  return { tenant, requestId, payload: message["payload"] };
}
