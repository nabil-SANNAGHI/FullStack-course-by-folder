// file: examples/4.3/quiz/quiz.mts
const b = Buffer.from([0x00, 0x00, 0x01, 0x2c, 0xff, 0xfe]);
console.log("u32:", b.readUInt32BE(0), b.readUInt32LE(0));
console.log("u16:", b.readUInt16BE(4), b.readInt16BE(4), b.readUInt16LE(4));
const text = "n\u00e9\u20ac";
console.log("text:", text.length, Buffer.byteLength(text), Buffer.from(text).length);
console.log("hex:", Buffer.from(text).toString("hex"));
