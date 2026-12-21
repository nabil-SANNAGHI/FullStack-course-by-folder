// file: examples/4.3/solutions/ex-chunks/split.mts
// Decode a text that arrives in two chunks, split at any byte offset (Section 4.3.4).
import { StringDecoder } from "node:string_decoder";

export const text = "Zoë pays 5€ 🙂";

// StringDecoder keeps the bytes of an incomplete character until the next write.
export function viaChunks(bytes: Buffer, at: number): string {
  const decoder = new StringDecoder("utf8");
  return decoder.write(bytes.subarray(0, at)) + decoder.end(bytes.subarray(at));
}

export function viaTextDecoder(bytes: Buffer, at: number): string {
  const decoder = new TextDecoder("utf-8");
  return decoder.decode(bytes.subarray(0, at), { stream: true })
    + decoder.decode(bytes.subarray(at));
}
