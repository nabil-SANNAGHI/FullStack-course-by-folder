// file: examples/5.1/body-cut.mts
// A cut copy of readBody from Section 4.7.4 (acme-orders/server/src/http/body.mts).
export async function readBody(
  source: AsyncIterable<Uint8Array> & { headers: { "content-length"?: string } },
  limit: number,
): Promise<Buffer> {
  const declared = Number(source.headers["content-length"] ?? 0);
  if (declared > limit) throw new RangeError(`body over ${limit} bytes`);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of source) {
    size += chunk.byteLength;
    if (size > limit) throw new RangeError(`body over ${limit} bytes`);
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
