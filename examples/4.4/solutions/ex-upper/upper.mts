// file: examples/4.4/solutions/ex-upper/upper.mts
import { Transform } from "node:stream";
import { StringDecoder } from "node:string_decoder";

export function upperLines(): Transform {
  const decoder = new StringDecoder("utf8");
  let rest = "";
  return new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      const parts = (rest + decoder.write(chunk)).split("\n");
      rest = parts.pop() ?? "";
      for (const line of parts) this.push(`${line.toUpperCase()}\n`);
      callback();
    },
    flush(callback) {
      rest += decoder.end();
      if (rest !== "") this.push(rest.toUpperCase());
      callback();
    },
  });
}
