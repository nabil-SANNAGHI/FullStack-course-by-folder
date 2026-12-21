// file: examples/4.4/exercises/ex-upper/upper.mts
// Exercise 2 (Sections 4.4.6 and 4.3.4): upper-case text line by line. Each line must
// leave as one piece ending in "\n"; the last line may have no newline (use flush).
// Bytes can be split anywhere, even inside a multi-byte character.
import { Transform } from "node:stream";

export function upperLines(): Transform {
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      callback(null, chunk.toString("utf8").toUpperCase()); // wrong: not by line
    },
  });
}
