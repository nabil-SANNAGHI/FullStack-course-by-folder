// file: acme-orders/api-express/test/stubs.mts
// By-hand stand-ins for a request, a response and `next`: no Express, no socket
// (Section 5.2.9). Not a *.test.mts file, so the runner does not run it.
import type { ServerResponse } from "node:http";
import type { NextFunction } from "express";
import { createLogger } from "../../server/src/log/logger.mts";
import type { Logger } from "../../server/src/log/logger.mts";

export interface Answer {
  status?: number;
  headers: Record<string, string>;
  body?: string;
  destroyed: boolean;
}

// What handleError needs of a response: headersSent, writeHead().end(), destroy().
export function stubRes(headersSent = false): { res: ServerResponse; answer: Answer } {
  const answer: Answer = { headers: {}, destroyed: false };
  const res = {
    headersSent,
    writeHead(status: number, headers: Record<string, string>) {
      answer.status = status;
      answer.headers = headers;
      return { end: (body: string) => void (answer.body = body) };
    },
    destroy: () => void (answer.destroyed = true),
  };
  return { res: res as unknown as ServerResponse, answer };
}

// A request with only the parts a test sets; R is the type the handler expects.
export function stubReq<R>(parts: object): R {
  return { params: {}, query: {}, body: undefined, headers: {}, ...parts } as R;
}

export function nextSpy(): { next: NextFunction; calls: unknown[][] } {
  const calls: unknown[][] = [];
  return { next: ((...args: unknown[]) => void calls.push(args)) as NextFunction, calls };
}

export function logRows(): { logger: Logger; rows: Record<string, unknown>[] } {
  const rows: Record<string, unknown>[] = [];
  const logger = createLogger({ sink: (line) => void rows.push(JSON.parse(line)) });
  return { logger, rows };
}
