// file: examples/4.10/solutions/ex-timing/diag-copy.mts
// Solution of exercise 6: the scratch copy of the diagnostics server, with
// GET /debug/timing behind the same guard. acme-orders is not edited.
import { createHash, timingSafeEqual } from "node:crypto";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import http from "node:http";
import type { IncomingMessage, Server } from "node:http";
import { createHistogram, performance } from "node:perf_hooks";

export interface Timing {
  summary(): { count: number; p50Ms: number; p99Ms: number; maxMs: number };
  stop(): void;
}

export function startTiming(): Timing {
  const histogram = createHistogram();
  const started = new WeakMap<IncomingMessage, number>();
  const onStart = (message: unknown): void => {
    const { request } = message as { request: IncomingMessage };
    if ((request.url ?? "").startsWith("/debug/")) return; // not the endpoint itself
    started.set(request, performance.now());
  };
  const onFinish = (message: unknown): void => {
    const { request } = message as { request: IncomingMessage };
    const from = started.get(request);
    if (from !== undefined) {
      histogram.record(Math.max(1, Math.round((performance.now() - from) * 1e6)));
    }
  };
  subscribe("http.server.request.start", onStart);
  subscribe("http.server.response.finish", onFinish);
  const ms = (ns: number): number => ns / 1e6;
  return {
    summary: () => ({
      count: histogram.count,
      p50Ms: ms(histogram.percentile(50)),
      p99Ms: ms(histogram.percentile(99)),
      maxMs: ms(histogram.max),
    }),
    stop: () => {
      unsubscribe("http.server.request.start", onStart);
      unsubscribe("http.server.response.finish", onFinish);
    },
  };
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
    if (path === "/debug/timing") {
      if (req.method !== "GET") {
        return send(res, 405, { error: { code: "METHOD" } }, "GET");
      }
      return send(res, 200, options.timing.summary());
    }
    if (path === "/debug/ping") {
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: { code: "NOT_FOUND" } });
  });
}
