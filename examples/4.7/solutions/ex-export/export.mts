// file: examples/4.7/solutions/ex-export/export.mts
// Exercise 4 (Sections 4.7.5 and 4.7.6): `pipeline` honours backpressure, destroys the
// source when the response closes early or the signal aborts, and rejects with a code.
import type { ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export async function streamExport(
  res: ServerResponse,
  source: AsyncIterable<Buffer>,
  signal: AbortSignal,
): Promise<"done" | "left"> {
  try {
    await pipeline(Readable.from(source), res, { signal });
    return "done";
  } catch (error) {
    const failure = error as { code?: string; name?: string };
    if (failure.code === "ERR_STREAM_PREMATURE_CLOSE" || failure.name === "AbortError") {
      return "left";
    }
    throw error;
  }
}
