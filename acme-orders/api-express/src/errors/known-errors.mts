// file: acme-orders/api-express/src/errors/known-errors.mts
// Turns what Express middleware rejects with into what mapError already knows
// (Section 5.2.2). body-parser's errors carry a `status` and a `type` but are not
// HttpErrors. Their `body` field holds the client's own bytes: it is never read here.
import { HttpError } from "../../../server/src/http/body.mts";

export function toKnownError(error: unknown): unknown {
  if (error instanceof HttpError || typeof error !== "object" || error === null) {
    return error;
  }
  const { status, type, limit } = error as Record<string, unknown>;
  if (typeof status !== "number" || !Number.isInteger(status)) return error;
  if (status < 400 || status > 499 || typeof type !== "string") return error;
  if (type === "entity.too.large") {
    const text = typeof limit === "number"
      ? `body over ${limit} bytes`
      : "body over the limit";
    return new HttpError(413, "BODY_TOO_LARGE", text);
  }
  if (type === "entity.parse.failed") {
    return new HttpError(400, "BAD_JSON", "the body is not JSON");
  }
  return new HttpError(status, "BAD_REQUEST", "the request cannot be read");
}
