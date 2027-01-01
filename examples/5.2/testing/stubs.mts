// file: examples/5.2/testing/stubs.mts
// By-hand stand-ins for a request, a response and `next` (no Express, no socket). The
// response records what a handler does; `strict` makes a header or a second answer
// after the first answer throw.
import type { NextFunction, Request, Response } from "express";

export interface Recorded {
  status: number;
  readonly bodies: unknown[];
  readonly headers: Record<string, string>;
}

export function stubReq<R = Request>(
  parts: { body?: unknown; params?: Record<string, string> },
): R {
  const req = { body: parts.body, params: parts.params ?? {}, query: {} };
  return req as unknown as R;
}

export function stubRes(strict = false): { res: Response; rec: Recorded } {
  const rec: Recorded = { status: 200, bodies: [], headers: {} };
  const res = {
    get headersSent() {
      return rec.bodies.length > 0;
    },
    status(code: number) {
      rec.status = code;
      return res;
    },
    set(name: string, value: string) {
      if (strict && rec.bodies.length > 0) throw new Error("header after the answer");
      rec.headers[name] = value;
      return res;
    },
    json(body: unknown) {
      if (strict && rec.bodies.length > 0) throw new Error("second answer");
      rec.bodies.push(body);
      return res;
    },
    destroy() {
      return res;
    },
  };
  return { res: res as unknown as Response, rec };
}

export function nextSpy(): { next: NextFunction; calls: unknown[][] } {
  const calls: unknown[][] = [];
  return { next: ((...args: unknown[]) => void calls.push(args)) as NextFunction, calls };
}
