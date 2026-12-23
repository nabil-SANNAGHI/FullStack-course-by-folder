// file: acme-orders/server/src/http/probes.mts
// Probe routes (Sections 4.11.6 and 4.11.11): /livez and /readyz answered in front of
// the order server, whose own listeners stay untouched. The wrapper bypasses the request
// context and the error handler (Sections 4.7.10, 4.8.8): a probe does no I/O of its own.
import type { RequestListener, Server, ServerResponse } from "node:http";

export type HealthState = "starting" | "ready" | "draining";
// A readiness check: false, a throw or no answer in time all mean "not ready".
export type Check = () => boolean | Promise<boolean>;

// One check's budget when the caller gives none: below the pod's 3 s liveness timeout.
export const DEFAULT_CHECK_MS = 1_000;

export interface HealthOptions {
  readonly checkTimeoutMs?: number; // one check's budget; default DEFAULT_CHECK_MS
}

export interface Snapshot {
  readonly state: HealthState;
  readonly reasons: readonly string[]; // empty exactly when the service is ready
}

export interface Health {
  readonly state: HealthState;
  markReady(): void; // starting -> ready; a draining service stays draining
  markDraining(): void;
  check(name: string, fn: Check): void;
  snapshot(): Promise<Snapshot>;
}

async function passes(fn: Check, ms: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<false>((resolve) => {
    timer = setTimeout(resolve, ms, false);
  });
  try {
    return (await Promise.race([(async () => fn())(), late])) === true;
  } catch {
    return false; // a throwing check is a failing one, never a failing probe
  } finally {
    clearTimeout(timer);
  }
}

export function createHealth(options: HealthOptions = {}): Health {
  const { checkTimeoutMs = DEFAULT_CHECK_MS } = options;
  let state: HealthState = "starting";
  const checks = new Map<string, Check>();
  return {
    get state() {
      return state;
    },
    markReady() {
      if (state === "starting") state = "ready";
    },
    markDraining() {
      state = "draining";
    },
    check(name, fn) {
      checks.set(name, fn);
    },
    async snapshot() {
      if (state !== "ready") return { state, reasons: [state] };
      const names = [...checks.keys()];
      const results = await Promise.all(
        [...checks.values()].map((fn) => passes(fn, checkTimeoutMs)),
      );
      return { state, reasons: names.filter((_name, i) => !results[i]) };
    },
  };
}

// A HEAD answer has the headers of a GET: Node sends no body for it (a test shows it).
function reply(res: ServerResponse, status: number, body: object): void {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(text),
    "cache-control": "no-store",
  });
  res.end(text);
}

// Takes the server's 'request' listeners and puts one in front of them. While
// draining, every response carries Connection: close, so a kept-alive client leaves
// (Section 4.7.7).
export function withProbes(server: Server, health: Health): void {
  const original = server.listeners("request") as RequestListener[];
  server.removeAllListeners("request");
  server.on("request", (req, res) => {
    let pathname = "";
    try {
      pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    } catch {
      // a bad target is the order server's 400 to give
    }
    if (health.state === "draining") res.setHeader("connection", "close");
    if (pathname !== "/livez" && pathname !== "/readyz") {
      for (const listener of original) listener.call(server, req, res);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("allow", "GET, HEAD");
      return reply(res, 405, { status: "method not allowed" });
    }
    if (pathname === "/livez") return reply(res, 200, { status: "ok" });
    void health.snapshot().then((snap) => {
      if (snap.reasons.length === 0) return reply(res, 200, { status: "ready" });
      reply(res, 503, { status: "not ready", reasons: snap.reasons });
    });
  });
}
