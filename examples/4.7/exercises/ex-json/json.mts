// file: examples/4.7/exercises/ex-json/json.mts
// Exercise 2 (Section 4.7.3): answer with JSON. The reply must carry a Content-Length
// (the byte length of the text, not its character count) and no chunked framing. A
// second call on the same response changes nothing and returns false. Today the body
// is written in pieces and a second call throws. Fix it.
import type { ServerResponse } from "node:http";

export function respondJson(res: ServerResponse, status: number, body: unknown): boolean {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.write(JSON.stringify(body));
  res.end();
  return true;
}
