// file: acme-orders/server/src/store/ndjson.mts
// Bytes in, one string per line out (Section 4.4.6, with the review fix): split first,
// then check the unfinished tail and each line, so a 64 KiB chunk of short lines passes.
import { Transform } from "node:stream";
import { StringDecoder } from "node:string_decoder";

export const MAX_LINE_CHARS = 1_048_576; // characters, not bytes

export class LineTooLongError extends Error {
  readonly limit: number;
  constructor(limit: number) {
    super(`line longer than ${limit} characters`);
    this.name = "LineTooLongError";
    this.limit = limit;
  }
}

// One "\r" before "\n" is dropped (CRLF); a bare "\r" stays. The decoder keeps a
// character cut between two chunks whole.
export function splitLines(maxLineChars: number = MAX_LINE_CHARS): Transform {
  const decoder = new StringDecoder("utf8");
  let held = "";
  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      held += decoder.write(chunk);
      const parts = held.split("\n");
      held = parts.pop() ?? ""; // the unfinished last line stays
      const lines = parts.map((p) => (p.endsWith("\r") ? p.slice(0, -1) : p));
      const tail = held.endsWith("\r") ? held.length - 1 : held.length; // "\r" may pair
      if (tail > maxLineChars || lines.some((l) => l.length > maxLineChars)) {
        callback(new LineTooLongError(maxLineChars));
        return;
      }
      for (const line of lines) this.push(line);
      callback();
    },
    flush(callback) {
      held += decoder.end();
      if (held.length > maxLineChars) callback(new LineTooLongError(maxLineChars));
      else {
        if (held !== "") this.push(held);
        callback();
      }
    },
  });
}
