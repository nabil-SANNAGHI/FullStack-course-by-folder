// file: examples/4.7/solutions/ex-json/json.mts
// Exercise 2 (Section 4.7.3): encode first, so the length is known; refuse a second
// call; send the head and the body in one `writeHead` and `end`.
import type { ServerResponse } from "node:http";

export function respondJson(res: ServerResponse, status: number, body: unknown): boolean {
  if (res.headersSent || res.writableEnded) return false;
  const payload = Buffer.from(JSON.stringify(body), "utf8");
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": payload.length,
  });
  res.end(payload);
  return true;
}
