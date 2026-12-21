// file: examples/4.3/solutions/ex-checksum/codec.mts
// A small copy of the lab's frame codec (Section 4.3.9): no currency, one order per
// call, no acme-orders import. Apply your change to the lab file the same way.
//   frame = u32 body length | body            (all numbers big endian)
//   body  = u8 version | u8 id length | id (UTF-8) | u16 line count | line*
//           | u32 checksum (sum of the body bytes before it, modulo 2 ** 32)
//   line  = u8 sku length | sku (UTF-8) | u32 quantity | u32 unit price (minor units)
export interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPriceMinor: number;
}

export interface Order {
  readonly id: string;
  readonly lines: readonly Line[];
}

export const VERSION = 1;

export class FrameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FrameError";
  }
}

// Adds the bytes. It catches a single flipped bit or a lost byte, not a swap.
export function byteSum(bytes: Uint8Array): number {
  let sum = 0;
  for (const byte of bytes) sum += byte;
  return sum % 2 ** 32;
}

export function encode(order: Order): Buffer {
  const idBytes = Buffer.byteLength(order.id);
  let size = 1 + 1 + idBytes + 2 + 4;
  for (const line of order.lines) size += 1 + Buffer.byteLength(line.sku) + 4 + 4;
  const out = Buffer.alloc(4 + size);
  let at = out.writeUInt32BE(size, 0);
  at = out.writeUInt8(VERSION, at);
  at = out.writeUInt8(idBytes, at);
  at += out.write(order.id, at, "utf8");
  at = out.writeUInt16BE(order.lines.length, at);
  for (const line of order.lines) {
    at = out.writeUInt8(Buffer.byteLength(line.sku), at);
    at += out.write(line.sku, at, "utf8");
    at = out.writeUInt32BE(line.quantity, at);
    at = out.writeUInt32BE(line.unitPriceMinor, at);
  }
  out.writeUInt32BE(byteSum(out.subarray(4, at)), at);
  return out;
}

function readBody(frame: Buffer): Order {
  if (frame.length < 4) throw new FrameError("frame is truncated");
  const body = frame.subarray(0, frame.length - 4);
  if (byteSum(body) !== frame.readUInt32BE(frame.length - 4)) {
    throw new FrameError("checksum mismatch");
  }
  let at = 0;
  const need = (n: number): void => {
    if (at + n > body.length) throw new FrameError("frame is truncated");
  };
  need(2);
  if (body.readUInt8(at++) !== VERSION) throw new FrameError("unknown version");
  const idBytes = body.readUInt8(at++);
  need(idBytes + 2);
  const id = body.toString("utf8", at, at + idBytes);
  at += idBytes;
  const count = body.readUInt16BE(at);
  at += 2;
  const lines: Line[] = [];
  for (let i = 0; i < count; i += 1) {
    need(1);
    const skuBytes = body.readUInt8(at++);
    need(skuBytes + 8);
    const sku = body.toString("utf8", at, at + skuBytes);
    at += skuBytes;
    lines.push({
      sku,
      quantity: body.readUInt32BE(at),
      unitPriceMinor: body.readUInt32BE(at + 4),
    });
    at += 8;
  }
  if (at !== body.length) throw new FrameError("bytes after the last line");
  return { id, lines };
}

export function decode(bytes: Buffer): { orders: Order[]; consumed: number } {
  const orders: Order[] = [];
  let at = 0;
  while (bytes.length - at >= 4) {
    const length = bytes.readUInt32BE(at);
    if (bytes.length - at - 4 < length) break; // incomplete: wait for more
    orders.push(readBody(bytes.subarray(at + 4, at + 4 + length)));
    at += 4 + length;
  }
  return { orders, consumed: at };
}
