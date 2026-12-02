// file: examples/1.6/solutions/ex-lines-of.mts
// Solution to "Independent: lines from chunks" (Section 1.6.10).

// Yields each complete line as soon as its newline arrives. A partial last line is
// kept in rest until the next chunk completes it, or yielded at the end.
export async function* linesOf(
  chunks: AsyncIterable<string>,
): AsyncGenerator<string, void, undefined> {
  let rest = "";
  for await (const chunk of chunks) {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop() ?? ""; // after the last newline: not complete yet
    yield* parts; // every complete line of this chunk (Section 1.5.5)
  }
  if (rest !== "") yield rest; // the last line had no newline
}
