// file: examples/4.10/exercises/ex-timing/diag-copy.mts
// Exercise 6 (Sections 4.10.5, 4.10.11): a SCRATCH COPY of the diagnostics server of
// Section 4.10.11, cut down to its guard and two routes. acme-orders is not edited.
// Add `GET /debug/timing`, fed by startTiming(), with the same token guard:
//  - answer 200 { count, p50Ms, p99Ms, maxMs } from the timing recorder; POST: 405
//    with `allow: GET`; no token or a wrong one: 401 (the guard already does it).
//  - startTiming() subscribes to `http.server.request.start` and
//    `http.server.response.finish`, records each request's duration in a
//    perf_hooks histogram (createHistogram; record whole nanoseconds, at least 1) and
//    ignores requests whose url starts with "/debug/" (the endpoint is not timed).
//  - summary() reports milliseconds: the histogram's percentiles are nanoseconds.
//  - stop() unsubscribes both; later requests are not counted.
// Today startTiming records nothing and the route answers 404.
import { createHash, timingSafeEqual } from "node:crypto";
import http from "node:http";
import type { Server } from "node:http";

export interface Timing {
  summary(): { count: number; p50Ms: number; p99Ms: number; maxMs: number };
  stop(): void;
}

export function startTiming(): Timing {
  return { summary: () => ({ count: 0, p50Ms: 0, p99Ms: 0, maxMs: 0 }), stop: () => {} };
}

function sameToken(given: string, expected: string): boolean {
  const digest = (text: string): Buffer => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export function createDiagCopy(options: { token: string; timing: Timing }): Server {
  const send = (
    res: http.ServerResponse, status: number, body: unknown, allow = "",
  ): void => {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (status === 401) headers["www-authenticate"] = "Bearer";
    if (allow !== "") headers["allow"] = allow;
    res.writeHead(status, headers).end(JSON.stringify(body));
  };
  return http.createServer((req, res) => {
    const header = req.headers.authorization ?? "";
    const given = /^Bearer /i.test(header) ? header.slice(7) : "";
    if (!sameToken(given, options.token)) {
      return send(res, 401, { error: { code: "UNAUTHORIZED" } });
    }
    const path = (req.url ?? "").split("?")[0];
    if (path === "/debug/ping") {
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: { code: "NOT_FOUND" } });
  });
}
