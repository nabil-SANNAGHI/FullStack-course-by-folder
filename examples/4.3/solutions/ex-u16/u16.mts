// file: examples/4.3/solutions/ex-u16/u16.mts
// Write a u16 (two-byte unsigned integer) in big and little endian (Section 4.3.5).
export type Order = "BE" | "LE";

export function writeU16(value: number, order: Order): Buffer {
  const out = Buffer.alloc(2);
  if (order === "BE") out.writeUInt16BE(value); // RangeError above 65535
  else out.writeUInt16LE(value);
  return out;
}

export function readU16(bytes: Buffer, order: Order): number {
  return order === "BE" ? bytes.readUInt16BE(0) : bytes.readUInt16LE(0);
}

if (import.meta.main) {
  const be = writeU16(0x0102, "BE");
  const le = writeU16(0x0102, "LE");
  console.log("BE:", be.toString("hex"));
  console.log("LE:", le.toString("hex"));
  console.log("BE bytes read as LE:", readU16(be, "LE"));
}
