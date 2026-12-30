// file: acme-orders/api-nest/test/app-exception-filter.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  All, BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get,
  HttpException, InternalServerErrorException, Param, Post, ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { MethodNotAllowed } from "../src/pipeline/method-not-allowed.mts";
import { bearer, startPipeline } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };

@Controller("fail")
class Fail {
  @Get("conflict")
  conflict(): never {
    throw new ConflictException({ error: { code: "DUPLICATE_REF" } });
  }

  @Get("teapot")
  teapot(): never {
    throw new HttpException("short and stout", 418);
  }

  @Get("denied")
  denied(): never {
    throw new ForbiddenException();
  }

  @Get("unauthorised")
  unauthorised(): never {
    throw new UnauthorizedException();
  }

  @Get("down")
  down(): never {
    throw new ServiceUnavailableException();
  }

  @Get("bare405")
  bare405(): never {
    throw new HttpException("no", 405);
  }

  @Get("edge499")
  edge499(): never {
    throw new HttpException("no", 499);
  }

  @Get("broken500")
  broken500(): never {
    throw new InternalServerErrorException();
  }

  @Get("plain")
  plain(): never {
    throw new BadRequestException("a text body");
  }

  @Get("bug")
  bug(): never {
    throw new Error("the disk /var/orders is full");
  }

  // What body-parser throws when Nest has not wrapped it.
  @Get("raw")
  raw(): never {
    throw Object.assign(new Error("too big"), { status: 413, type: "entity.too.large" });
  }

  @Get("wrapped")
  wrapped(): never {
    throw new BadRequestException("x", { cause: new Error("not a parser error") });
  }

  @Get("item/:id")
  item(@Param("id") id: string): string {
    return id;
  }

  @Post("echo")
  echo(@Body() body: unknown): unknown {
    return body;
  }

  @Get("verb")
  verb(): string {
    return "verb";
  }

  // Declared after the real route, so a GET never reaches it (Section 5.4.2).
  @All("verb")
  other(): never {
    throw new MethodNotAllowed("GET");
  }
}

test("an HttpException keeps its status; the code is its own or a default", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Fail]);
    const conflict = await fetch(`${base}/fail/conflict`, { headers: bearer });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.headers.get("allow"), null);
    assert.deepEqual(await conflict.json(),
      { error: { code: "DUPLICATE_REF", message: "Conflict" } });
    for (const [path, status, message] of [
      ["teapot", 418, "I'm a Teapot"], ["plain", 400, "Bad Request"],
    ] as const) {
      const res = await fetch(`${base}/fail/${path}`, { headers: bearer });
      assert.equal(res.status, status, path);
      assert.deepEqual(await res.json(), { error: { code: "BAD_REQUEST", message } });
    }
    const lost = await fetch(`${base}/nowhere`, { headers: bearer });
    assert.equal(lost.status, 404);
    assert.deepEqual(await lost.json(),
      { error: { code: "NOT_FOUND", message: "Not Found" } });
  });

test("a bare 401 or 403 gets its own code, not BAD_REQUEST", limit, async (t) => {
  const { base } = await startPipeline(t, [Fail]);
  for (const [path, status, code] of [
    ["unauthorised", 401, "UNAUTHENTICATED"], ["denied", 403, "FORBIDDEN"],
  ] as const) {
    const res = await fetch(`${base}/fail/${path}`, { headers: bearer });
    assert.equal(res.status, status, path);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, code, path);
  }
});

test("a bare 405 or 5xx gets the code of its class; 499 is still 4xx", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Fail]);
    for (const [path, status, code] of [
      ["bare405", 405, "METHOD_NOT_ALLOWED"], ["edge499", 499, "BAD_REQUEST"],
      ["broken500", 500, "INTERNAL"], ["down", 503, "INTERNAL"],
    ] as const) {
      const res = await fetch(`${base}/fail/${path}`, { headers: bearer });
      assert.equal(res.status, status, path);
      const body = (await res.json()) as { error: { code: string } };
      assert.equal(body.error.code, code, path);
    }
  });

test("a plain Error is 500 INTERNAL with no message; the log has it", limit,
  async (t) => {
    const { base, rows } = await startPipeline(t, [Fail]);
    const res = await fetch(`${base}/fail/bug`, { headers: bearer });
    assert.equal(res.status, 500);
    assert.equal(await res.text(), '{"error":{"code":"INTERNAL"}}');
    const failed = rows.find((row) => row["msg"] === "request failed");
    assert.match(JSON.stringify(failed), /the disk \/var\/orders is full/);
    assert.equal(failed?.["tenantId"], "unknown"); // no request context until Lab B
    const raw = await fetch(`${base}/fail/raw`, { headers: bearer });
    assert.equal(raw.status, 413); // a parser error that Nest did not wrap
  });

test("what Nest wrapped is read from its cause", limit, async (t) => {
  const { base } = await startPipeline(t, [Fail]);
  const headers = { ...bearer, "content-type": "application/json" };
  const json = await fetch(`${base}/fail/echo`, { method: "POST", headers, body: "{" });
  assert.equal(json.status, 400);
  assert.deepEqual(await json.json(),
    { error: { code: "BAD_JSON", message: "the body is not JSON" } });
  const url = await fetch(`${base}/fail/item/%E0%A4%A`, { headers: bearer });
  assert.equal(url.status, 400);
  assert.equal(((await url.json()) as { error: { code: string } }).error.code, "BAD_URL");
  const other = await fetch(`${base}/fail/wrapped`, { headers: bearer });
  assert.equal(other.status, 400); // a cause that is no parser error is ignored
  assert.equal(((await other.json()) as { error: { code: string } }).error.code,
    "BAD_REQUEST");
});

test("MethodNotAllowed is 405 and the filter sets Allow", limit, async (t) => {
  const { base } = await startPipeline(t, [Fail]);
  const res = await fetch(`${base}/fail/verb`, { method: "PUT", headers: bearer });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "GET");
  assert.deepEqual(await res.json(),
    { error: { code: "METHOD_NOT_ALLOWED", message: "Method Not Allowed" } });
});
