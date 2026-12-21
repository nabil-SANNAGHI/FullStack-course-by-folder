// file: examples/4.3/frame-toy.mts
export const HEADER_BYTES = 4;
export const MAX_BODY_BYTES = 1024;

export class FrameError extends Error {}

export const encode = (text: string): Buffer => {
  const body = Buffer.from(text, "utf8");
  const frame = Buffer.allocUnsafeSlow(HEADER_BYTES + body.length);
  frame.writeUInt32BE(body.length, 0);
  body.copy(frame, HEADER_BYTES);
  return frame;
};

export class FrameParser {
  #chunks: Buffer[] = [];
  #held = 0;
  #need = HEADER_BYTES;
  #failed: FrameError | undefined;

  get pendingBytes(): number {
    return this.#held;
  }

  push(chunk: Uint8Array): string[] {
    if (this.#failed) throw this.#failed;
    const texts: string[] = [];
    this.#chunks.push(Buffer.from(chunk));
    this.#held += chunk.byteLength;
    if (this.#held < this.#need) return texts;
    const buf = Buffer.concat(this.#chunks, this.#held);
    let at = 0;
    this.#need = HEADER_BYTES;
    while (buf.length - at >= HEADER_BYTES) {
      const length = buf.readUInt32BE(at);
      if (length > MAX_BODY_BYTES) {
        this.#failed = new FrameError(`length ${length} > ${MAX_BODY_BYTES}`);
        throw this.#failed;
      }
      const end = at + HEADER_BYTES + length;
      if (buf.length < end) {
        this.#need = end - at;
        break;
      }
      texts.push(buf.toString("utf8", at + HEADER_BYTES, end));
      at = end;
    }
    const rest = buf.subarray(at);
    this.#chunks = rest.length > 0 ? [rest] : [];
    this.#held = rest.length;
    return texts;
  }
}
