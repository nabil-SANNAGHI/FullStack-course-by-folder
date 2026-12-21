// file: acme-orders/server/src/codec/cursor.mts
// An opaque cursor for "the page after this order" (Chapter 4.3). Bytes, then base64url.
//   cursor = u8 version | u64 big-endian createdAtMs | u8 id length | id (UTF-8)
export interface Cursor {
  readonly createdAtMs: number;
  readonly id: string;
}

export const CURSOR_VERSION = 1;
export const MAX_CURSOR_CHARS = 512;

export class CursorError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CursorError";
  }
}

export function encodeCursor(cursor: Cursor): string {
  const id = Buffer.byteLength(cursor.id);
  if (id > 255) throw new RangeError("cursor id is longer than 255 bytes");
  if (!Number.isSafeInteger(cursor.createdAtMs) || cursor.createdAtMs < 0) {
    throw new RangeError("createdAtMs must be a non-negative safe integer");
  }
  const bytes = Buffer.alloc(1 + 8 + 1 + id);
  bytes.writeUInt8(CURSOR_VERSION, 0);
  bytes.writeBigUInt64BE(BigInt(cursor.createdAtMs), 1);
  bytes.writeUInt8(id, 9);
  bytes.write(cursor.id, 10, "utf8");
  return bytes.toString("base64url");
}

// Buffer.from(text, "base64url") never throws: it skips what it cannot read. So the
// checks below run in this order, each one before the decoder can be fooled.
export function decodeCursor(text: string): Cursor {
  // 1. Alphabet and length: nothing outside A-Z a-z 0-9 - _ (no "=" padding).
  if (text.length === 0 || text.length > MAX_CURSOR_CHARS) {
    throw new CursorError("cursor has a bad length");
  }
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new CursorError("cursor has bad characters");
  // 2. Canonical round trip: re-encoding the bytes must give back exactly this text.
  const bytes = Buffer.from(text, "base64url");
  if (bytes.toString("base64url") !== text) {
    throw new CursorError("cursor is not canonical");
  }
  // 3. Version and lengths.
  if (bytes.length < 10 || bytes.readUInt8(0) !== CURSOR_VERSION) {
    throw new CursorError("cursor has an unknown version or is too short");
  }
  const idLength = bytes.readUInt8(9);
  if (bytes.length !== 10 + idLength) {
    throw new CursorError("cursor length does not match");
  }
  const createdAt = bytes.readBigUInt64BE(1);
  if (createdAt > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new CursorError("time is too large");
  }
  // 4. The id must be valid UTF-8: fatal throws instead of writing U+FFFD (4.3.3).
  try {
    const id = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(10));
    return { createdAtMs: Number(createdAt), id };
  } catch (cause) {
    throw new CursorError("cursor id is not UTF-8", { cause });
  }
}
