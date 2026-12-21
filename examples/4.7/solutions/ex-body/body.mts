// file: examples/4.7/solutions/ex-body/body.mts
// Exercise 1 (Section 4.7.4): the declared length first, then the counted bytes, and
// `destroyOnReturn: false` so that leaving the loop does not destroy the request.
import type { IncomingMessage } from "node:http";

export class BodyTooLarge extends Error {
  readonly limit: number;
  constructor(limit: number) {
    super(`body over ${limit} bytes`);
    this.name = "BodyTooLarge";
    this.limit = limit;
  }
}

export async function readBodyLimited(
  req: IncomingMessage,
  limit: number,
): Promise<Buffer> {
  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > limit) throw new BodyTooLarge(limit);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new BodyTooLarge(limit);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}
