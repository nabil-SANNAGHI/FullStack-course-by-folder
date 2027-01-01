// file: acme-orders/api-nest/src/pipeline/known-error.mts
// Turns what Nest throws into what mapError already knows (Section 4.8.8). Nest's own
// HttpException family keeps its status; a body-parser or URI error that Nest wrapped
// is read from `cause`; a body `{ error: { code } }` keeps its code.
import { HttpException } from "@nestjs/common";
import { STATUS_CODES } from "node:http";
import { toKnownError } from "../../../api-express/src/errors/known-errors.mts";
import { HttpError } from "../../../server/src/http/body.mts";

interface CodedBody {
  readonly error: { readonly code: string; readonly message?: string };
}

const isCoded = (body: unknown): body is CodedBody =>
  typeof (body as Partial<CodedBody> | null)?.error?.code === "string";

export function toKnownNestError(exception: unknown): unknown {
  if (!(exception instanceof HttpException)) return toKnownError(exception);
  const status = exception.getStatus();
  const text = STATUS_CODES[status] ?? "";
  if (exception.cause instanceof URIError) return exception.cause;
  if (exception.cause !== undefined) {
    const known = toKnownError(exception.cause);
    if (known instanceof HttpError) return known;
  }
  const body = exception.getResponse();
  if (isCoded(body)) {
    return new HttpError(status, body.error.code, body.error.message ?? text);
  }
  return new HttpError(status, status === 404 ? "NOT_FOUND" : "BAD_REQUEST", text);
}
