// file: acme-orders/server/src/codec/order-frame.mts
// Length-prefixed binary frames for orders (Chapter 4.3). Big-endian numbers.
//   frame = u32 body length | body
//   body  = u8 version | u8 id length | id (UTF-8) | currency (3 ASCII bytes)
//           | u16 line count | line*
//   line  = u8 sku length | sku (UTF-8) | u32 quantity | u32 unit price (minor units)
import { sku } from "acme-orders";
import type { PricedLine } from "acme-orders";

export interface FrameOrder {
  readonly id: string;
  readonly currency: string;
  readonly lines: readonly PricedLine[];
}

export const FRAME_VERSION = 1;
export const HEADER_BYTES = 4;
export const MAX_BODY_BYTES = 1024 * 1024; // refuse bigger frames before waiting for them

export class FrameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FrameError";
  }
}

function bodySize(order: FrameOrder): number {
  const id = Buffer.byteLength(order.id);
  let size = 1 + 1 + id + 3 + 2;
  for (const line of order.lines) size += 1 + Buffer.byteLength(line.sku) + 4 + 4;
  return size;
}

function writeOrder(order: FrameOrder, out: Buffer, start: number): number {
  const id = Buffer.byteLength(order.id);
  if (id > 255) throw new RangeError("order id is longer than 255 bytes");
  if (!/^[A-Z]{3}$/.test(order.currency)) throw new RangeError("currency is not ISO");
  if (order.lines.length > 0xffff) throw new RangeError("too many lines");
  let at = start;
  at = out.writeUInt32BE(bodySize(order), at);
  at = out.writeUInt8(FRAME_VERSION, at);
  at = out.writeUInt8(id, at);
  at += out.write(order.id, at, "utf8");
  at += out.write(order.currency, at, "ascii");
  at = out.writeUInt16BE(order.lines.length, at);
  for (const line of order.lines) {
    const skuBytes = Buffer.byteLength(line.sku);
    if (skuBytes > 255) throw new RangeError("sku is longer than 255 bytes");
    at = out.writeUInt8(skuBytes, at);
    at += out.write(line.sku, at, "utf8");
    if (!Number.isInteger(line.quantity) || !Number.isInteger(line.unitPriceMinor)) {
      throw new RangeError("quantity and price must be integers"); // NaN, 1.5
    }
    at = out.writeUInt32BE(line.quantity, at); // RangeError above 2^32 - 1
    at = out.writeUInt32BE(line.unitPriceMinor, at);
  }
  return at;
}

// One buffer for the whole batch, with its own ArrayBuffer of exactly the right size,
// so it can be transferred (Section 4.3.8). allocUnsafeSlow skips the zero fill and
// the pool; every byte is written below.
export function encodeOrders(orders: readonly FrameOrder[]): Buffer {
  const total = orders.reduce((sum, o) => sum + HEADER_BYTES + bodySize(o), 0);
  const out = Buffer.allocUnsafeSlow(total);
  let at = 0;
  for (const order of orders) at = writeOrder(order, out, at);
  return out;
}

export const encodeOrder = (order: FrameOrder): Buffer => encodeOrders([order]);

// The type of Buffer#buffer includes SharedArrayBuffer (Section 4.2.7), so a transfer
// list needs this one checked narrowing instead of a cast at every call site.
export function toFrame(buf: Buffer): ArrayBuffer {
  const own = buf.buffer;
  if (!(own instanceof ArrayBuffer)) throw new TypeError("not an ArrayBuffer");
  if (buf.byteOffset === 0 && own.byteLength === buf.length) return own;
  return own.slice(buf.byteOffset, buf.byteOffset + buf.length); // a copy
}

export interface Decoded {
  readonly orders: FrameOrder[];
  readonly consumed: number; // bytes of complete frames; the rest waits for more input
}

function readBody(body: Buffer): FrameOrder {
  let at = 0;
  const need = (n: number): void => {
    if (at + n > body.length) throw new FrameError("frame is truncated");
  };
  need(2);
  if (body.readUInt8(at++) !== FRAME_VERSION) throw new FrameError("unknown version");
  const idLength = body.readUInt8(at++);
  need(idLength + 3 + 2);
  const id = body.toString("utf8", at, at + idLength);
  at += idLength;
  const currency = body.toString("ascii", at, at + 3);
  at += 3;
  const count = body.readUInt16BE(at);
  at += 2;
  const lines: PricedLine[] = [];
  for (let i = 0; i < count; i += 1) {
    need(1);
    const skuLength = body.readUInt8(at++);
    need(skuLength + 8);
    const text = body.toString("utf8", at, at + skuLength);
    at += skuLength;
    const quantity = body.readUInt32BE(at);
    const unitPriceMinor = body.readUInt32BE(at + 4);
    at += 8;
    lines.push({ sku: sku(text), quantity, unitPriceMinor });
  }
  if (at !== body.length) throw new FrameError("frame has bytes after its last line");
  return { id, currency, lines };
}

export function decodeOrders(input: Uint8Array): Decoded {
  // A view over the same memory (Section 4.3.2); nothing is copied.
  const bytes = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  const orders: FrameOrder[] = [];
  let at = 0;
  while (bytes.length - at >= HEADER_BYTES) {
    const length = bytes.readUInt32BE(at);
    if (length > MAX_BODY_BYTES) throw new FrameError(`frame body of ${length} bytes`);
    if (bytes.length - at - HEADER_BYTES < length) break; // incomplete: wait
    const start = at + HEADER_BYTES;
    orders.push(readBody(bytes.subarray(start, start + length)));
    at = start + length;
  }
  return { orders, consumed: at };
}

// For a source that delivers arbitrary pieces (a socket, Chapter 4.7). Pieces are
// collected and joined once, when the bytes held could complete the next frame.
// After a bad frame the decoder is failed: later pushes throw the same error.
export function createFrameDecoder(): {
  push(chunk: Uint8Array): FrameOrder[];
  pendingBytes(): number;
} {
  let pieces: Uint8Array[] = [];
  let held = 0;
  let need = HEADER_BYTES; // bytes held before a frame can be complete
  let failure: Error | undefined;
  return {
    push(chunk) {
      if (failure) throw failure;
      pieces.push(chunk);
      held += chunk.length;
      if (held < need) return [];
      try {
        const joined = Buffer.concat(pieces, held);
        const { orders, consumed } = decodeOrders(joined);
        const rest = joined.subarray(consumed);
        pieces = rest.length > 0 ? [new Uint8Array(rest)] : []; // copy: old bytes go
        held = rest.length;
        need = held >= HEADER_BYTES ? HEADER_BYTES + rest.readUInt32BE(0) : HEADER_BYTES;
        return orders;
      } catch (error) {
        failure = error instanceof Error ? error : new FrameError("decoding failed");
        pieces = [];
        held = 0;
        throw failure;
      }
    },
    pendingBytes: () => held,
  };
}
