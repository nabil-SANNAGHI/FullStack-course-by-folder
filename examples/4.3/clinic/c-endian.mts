// file: examples/4.3/clinic/c-endian.mts (case c: writer and reader disagree)
const wire = Buffer.alloc(4);
wire.writeUInt32LE(232, 0);

console.log("bytes on the wire:", wire.toString("hex"));
console.log("read as big endian :", wire.readUInt32BE(0));
console.log("read as little endian:", wire.readUInt32LE(0));
