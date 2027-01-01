// file: acme-orders/api-nest/src/pipeline/known-error.mts
// Turns what Nest throws into what mapError already knows (Section 4.8.8). Nest's own
// HttpException family keeps its status; a body-parser or URI error that Nest wrapped
// is read from `cause`; a body `{ error: { code } }` keeps its code; a bare exception
// gets the code of its status class.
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
  return new HttpError(status, defaultCode(status), text);
}

// The code of an exception that carries none: 401, 403, 404, 405 and 5xx have their own.
function defaultCode(status: number): string {
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 405) return "METHOD_NOT_ALLOWED";
  return status >= 500 ? "INTERNAL" : "BAD_REQUEST";
}
