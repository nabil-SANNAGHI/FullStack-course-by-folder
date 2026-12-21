// file: examples/4.7/exercises/ex-export/export.mts
// Exercise 4 (Sections 4.7.5 and 4.7.6): stream a long export to a client. Return
// "done" when every chunk was sent and "left" when the client left or `signal`
// aborted. In both cases the source must be closed (its `finally` runs) and no more
// chunks may be produced. Today the loop ignores both, and ignores backpressure.
import type { ServerResponse } from "node:http";

export async function streamExport(
  res: ServerResponse,
  source: AsyncIterable<Buffer>,
  signal: AbortSignal,
): Promise<"done" | "left"> {
  for await (const chunk of source) res.write(chunk);
  res.end();
  return "done";
}
