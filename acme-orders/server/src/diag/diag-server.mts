// file: acme-orders/server/src/diag/diag-server.mts
// The diagnostics endpoint (Section 4.10.11): its own http.Server, on loopback only, so
// the order server's port never carries a diagnostic. Every route needs the bearer token.
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import http from "node:http";
import type { Server } from "node:http";
import path from "node:path";
import { getHeapStatistics } from "node:v8";
import { withContext } from "../context/request-context.mts";
import { listen } from "../http/http-server.mts";
import { silentLogger } from "../log/logger.mts";
import type { Logger } from "../log/logger.mts";
import type { LoopReport } from "../loop-probe.mts";
import { externalRising, floorRising, growth } from "./memory-sampler.mts";
import type { MemorySampler } from "./memory-sampler.mts";
import type { SnapshotTrigger } from "./snapshot-trigger.mts";

export const DIAG_HOST = "127.0.0.1";
const FLOOR_WINDOWS = 3;
const ROUTES = new Set(["/debug/memory", "/debug/loop", "/debug/heapsnapshot"]);

export interface DiagServerOptions {
  readonly token: string;
  readonly sampler: MemorySampler;
  readonly trigger: SnapshotTrigger;
  readonly loop: { report(): LoopReport }; // the LoopProbe of Section 4.1.11
  readonly logger?: Logger;
}

// Equal-length digests, so a token of any length compares without a throw, and the time
// taken does not depend on where the first difference is (Part 08 teaches node:crypto).
export function sameToken(given: string, expected: string): boolean {
  const digest = (text: string): Buffer => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

interface Answer {
  readonly status: number;
  readonly body: unknown;
  readonly allow?: string;
}
const answer = (status: number, code: string): Answer => ({
  status,
  body: { error: { code } },
});
const notAllowed = (allow: string): Answer => ({
  ...answer(405, "METHOD_NOT_ALLOWED"),
  allow,
});

export function createDiagServer(options: DiagServerOptions): Server {
  const { token, sampler, trigger, loop } = options;
  if (token === "") throw new TypeError("a diagnostics token is required");
  const logger = options.logger ?? silentLogger;

  function route(method: string, pathname: string): Answer {
    if (pathname === "/debug/memory" || pathname === "/debug/loop") {
      if (method !== "GET") return notAllowed("GET");
      if (pathname === "/debug/loop") return { status: 200, body: loop.report() };
      const samples = sampler.samples();
      return {
        status: 200,
        body: {
          latest: sampler.latest() ?? null,
          samples: samples.length,
          heapSizeLimit: getHeapStatistics().heap_size_limit,
          growthBytesPerMinute: growth(samples),
          floorRising: floorRising(samples, FLOOR_WINDOWS), // the JavaScript heap only
          externalRising: externalRising(samples, FLOOR_WINDOWS), // Buffers (4.10.13)
        },
      };
    }
    if (pathname === "/debug/heapsnapshot") {
      if (method !== "POST") return notAllowed("POST");
      const result = trigger.trigger();
      if (result.ok) return { status: 201, body: { file: path.basename(result.file) } };
      return answer(result.reason === "too-soon" ? 429 : 503, result.reason);
    }
    return answer(404, "NOT_FOUND");
  }

  return http.createServer((req, res) => {
    const requestId = randomUUID(); // never taken from the caller
    res.setHeader("x-request-id", requestId);
    withContext({ requestId, tenantId: "diag" }, () => {
      // The Authorization header is the only place a token is read: never the URL.
      const header = req.headers.authorization ?? "";
      const given = /^Bearer /i.test(header) ? header.slice(7) : ""; // any letter case
      const pathname = (req.url ?? "").split("?")[0] ?? "";
      const method = req.method ?? "GET";
      const known = ROUTES.has(pathname) ? pathname : "other"; // not caller text
      let result: Answer;
      try {
        const allowed = sameToken(given, token);
        result = allowed ? route(method, pathname) : answer(401, "UNAUTHORIZED");
      } catch (error) {
        // The error only: never the request, its headers or its URL.
        logger.error("diag failed", { error });
        result = answer(500, "INTERNAL");
      }
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (result.status === 401) headers["www-authenticate"] = "Bearer";
      if (result.allow !== undefined) headers["allow"] = result.allow;
      res.writeHead(result.status, headers).end(JSON.stringify(result.body));
      logger.info("diag access", { method, route: known, status: result.status });
    });
  });
}

// Binds loopback only, through the order server's listen(); port 0 picks a free port.
export async function startDiagServer(
  options: DiagServerOptions,
  port: number,
): Promise<{ readonly server: Server; readonly port: number }> {
  const server = createDiagServer(options);
  return { server, port: await listen(server, port, DIAG_HOST) };
}
