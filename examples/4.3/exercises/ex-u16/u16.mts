// file: examples/4.3/exercises/ex-u16/u16.mts
// Write a u16 (two-byte unsigned integer) in big and little endian (Section 4.3.5).
export type Order = "BE" | "LE";

export function writeU16(value: number, order: Order): Buffer {
  // TODO: return a 2-byte Buffer holding value in the given byte order.
  void value;
  void order;
  return Buffer.alloc(0);
}

export function readU16(bytes: Buffer, order: Order): number {
  // TODO: read two bytes at offset 0 in the given byte order.
  void bytes;
  void order;
  return -1;
}

if (import.meta.main) {
  const be = writeU16(0x0102, "BE");
  const le = writeU16(0x0102, "LE");
  console.log("BE:", be.toString("hex"));
  console.log("LE:", le.toString("hex"));
  console.log("BE bytes read as LE:", readU16(be, "LE"));
}
