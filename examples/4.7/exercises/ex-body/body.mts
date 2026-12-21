// file: examples/4.7/exercises/ex-body/body.mts
// Exercise 1 (Section 4.7.4): read a request body of at most `limit` bytes. Past the
// cap, throw BodyTooLarge (the caller answers 413). Decide early: from the declared
// length before reading, and from the counted bytes while reading. Leave the request
// open, so the 413 can still go out. Today it reads everything first. Fix it.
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
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks);
  if (body.length > limit) throw new BodyTooLarge(limit);
  return body;
}
