// file: acme-orders/server/src/http/body.mts
// A size-capped request body reader (Section 4.7.4): the answer to a body over the cap
// is 413, decided from the declared length first and from the counted bytes after.
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

// Less than an IncomingMessage, so a test can hand the reader a plain object.
export interface BodySource extends AsyncIterable<Uint8Array> {
  readonly headers: { readonly "content-length"?: string | undefined };
}

export async function readBody(source: BodySource, limit: number): Promise<Buffer> {
  const declared = Number(source.headers["content-length"] ?? 0);
  if (declared > limit) {
    throw new HttpError(413, "BODY_TOO_LARGE", `body over ${limit} bytes`);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of source) {
    size += chunk.byteLength;
    if (size > limit) {
      // leaving the loop destroys a real request (Section 4.7.4)
      throw new HttpError(413, "BODY_TOO_LARGE", `body over ${limit} bytes`);
    }
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function readJsonBody(source: BodySource, limit: number): Promise<unknown> {
  const text = (await readBody(source, limit)).toString("utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "BAD_JSON", "the body is not JSON");
  }
}
