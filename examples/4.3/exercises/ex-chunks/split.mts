// file: examples/4.3/exercises/ex-chunks/split.mts
// Decode a text that arrives in two chunks, split at any byte offset (Section 4.3.4).

export const text = "Zoë pays 5€ 🙂";

// Naive: decode each chunk alone. TODO: StringDecoder (Section 4.3.4).
export function viaChunks(bytes: Buffer, at: number): string {
  return bytes.subarray(0, at).toString("utf8") + bytes.subarray(at).toString("utf8");
}

// TODO: the same with TextDecoder and `{ stream: true }` (Section 4.3.3).
export function viaTextDecoder(bytes: Buffer, at: number): string {
  return viaChunks(bytes, at);
}
