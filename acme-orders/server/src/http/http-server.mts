// file: acme-orders/server/src/http/http-server.mts
// The order HTTP server: three order routes and a health check, one request context
// per request (Section 4.7.10), the timeouts passed explicitly (Section 4.7.6).
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import http from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseSupplierOrder } from "acme-orders";
import { withContext } from "../context/request-context.mts";
import type { OrderStore } from "../store/file-store.mts";
import { HttpError, readJsonBody } from "./body.mts";

export interface OrderServerOptions {
  readonly store: OrderStore;
  readonly exportLines: () => Readable;
  readonly bodyLimit?: number;
  readonly headersTimeout?: number;
  readonly requestTimeout?: number;
  readonly keepAliveTimeout?: number;
  readonly checkIntervalMs?: number;
}

// A client-supplied id is a log field, so only a short, plain one is accepted.
const SAFE_ID = /^[\w.-]{1,64}$/;
const safe = (value: string | string[] | undefined): string | undefined =>
  typeof value === "string" && SAFE_ID.test(value) ? value : undefined;

function send(res: ServerResponse, status: number, body: unknown, close = false): void {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (close) headers["connection"] = "close"; // an unread body must not be reused
  res.writeHead(status, headers).end(JSON.stringify(body));
}

function notAllowed(res: ServerResponse, allow: string): void {
  res.setHeader("allow", allow);
  send(res, 405, { error: { code: "METHOD_NOT_ALLOWED" } });
}

export function createOrderServer(options: OrderServerOptions): Server {
  const { store, exportLines, bodyLimit = 1_048_576 } = options;

  async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let pathname: string;
    try {
      ({ pathname } = new URL(req.url ?? "/", "http://localhost"));
    } catch {
      throw new HttpError(400, "BAD_URL", "the request target is not a valid URL");
    }
    const method = req.method ?? "GET";
    if (pathname === "/health") {
      if (method !== "GET") return notAllowed(res, "GET");
      return send(res, 200, { status: "ok" });
    }
    if (pathname === "/orders") {
      if (method !== "POST") return notAllowed(res, "POST");
      const parsed = parseSupplierOrder(await readJsonBody(req, bodyLimit));
      if (!parsed.ok) throw new HttpError(400, "INVALID_ORDER", parsed.error.message);
      await store.put(parsed.value);
      res.setHeader("location", `/orders/${encodeURIComponent(parsed.value.ref)}`);
      return send(res, 201, { ref: parsed.value.ref });
    }
    if (pathname.startsWith("/orders/")) {
      if (method !== "GET") return notAllowed(res, "GET");
      if (pathname === "/orders/export") {
        res.writeHead(200, { "content-type": "application/x-ndjson" });
        return pipeline(exportLines(), res); // a client that leaves destroys the source
      }
      const ref = decodeURIComponent(pathname.slice("/orders/".length));
      const order = store.get(ref);
      if (order === undefined) return send(res, 404, { error: { code: "NOT_FOUND" } });
      return send(res, 200, order);
    }
    send(res, 404, { error: { code: "NOT_FOUND" } });
  }

  function fail(res: ServerResponse, error: unknown): void {
    if (res.headersSent) return void res.destroy();
    if (error instanceof HttpError) {
      const body = { error: { code: error.code, message: error.message } };
      return send(res, error.status, body, error.status === 413);
    }
    if (error instanceof URIError) return send(res, 400, { error: { code: "BAD_URL" } });
    send(res, 500, { error: { code: "INTERNAL" } }); // no detail, nothing logged yet
  }

  return http.createServer(
    {
      headersTimeout: options.headersTimeout ?? 60_000,
      requestTimeout: options.requestTimeout ?? 300_000,
      keepAliveTimeout: options.keepAliveTimeout ?? 5_000,
      connectionsCheckingInterval: options.checkIntervalMs ?? 30_000,
    },
    (req, res) => {
      const requestId = safe(req.headers["x-request-id"]) ?? randomUUID();
      const tenantId = safe(req.headers["x-tenant-id"]) ?? "unknown";
      res.setHeader("x-request-id", requestId);
      // run, not enterWith (Section 4.7.10); one .catch here, Chapter 4.8 does better
      withContext({ requestId, tenantId }, () => {
        route(req, res).catch((error: unknown) => fail(res, error));
      });
    },
  );
}

// once(): a bind error such as EADDRINUSE rejects instead of being thrown later.
export async function listen(
  server: Server,
  port = 0,
  host = "127.0.0.1",
): Promise<number> {
  const ready = once(server, "listening");
  server.listen(port, host);
  await ready;
  return (server.address() as AddressInfo).port;
}
