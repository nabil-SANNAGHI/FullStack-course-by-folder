import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";
import {
  isProtected,
  isWellFormed,
  rejectsWrite,
  resolveTenant,
} from "../src/auth/rules";
import { sessionFromToken } from "../src/auth/session";

test("rules: the backoffice and staff prefixes are protected, nothing else", () => {
  for (const path of ["/backoffice", "/backoffice/publish", "/staff", "/staff/orders"]) {
    assert.equal(isProtected(path), true, path);
  }
  for (const path of ["/", "/catalog", "/sign-in", "/staffer", "/api/orders"]) {
    assert.equal(isProtected(path), false, path);
  }
});

test("rules: optimistic check is shape only; the lookup knows tokens", () => {
  assert.equal(isWellFormed("anything"), true);
  assert.equal(isWellFormed("two words"), false);
  assert.equal(isWellFormed(undefined), false);
  assert.equal(sessionFromToken("anything"), null);
  assert.equal(sessionFromToken("tok-ana")?.tenant, "acme");
  assert.equal(sessionFromToken(undefined), null);
});

test("rules: a missing or odd tenant cookie means public", () => {
  assert.equal(resolveTenant("acme"), "acme");
  assert.equal(resolveTenant(undefined), "public");
  assert.equal(resolveTenant("Acme Corp"), "public");
  assert.equal(resolveTenant(""), "public");
});

test("rules: only writes to /api/orders need a key", () => {
  assert.equal(rejectsWrite("POST", "/api/orders", false), true);
  assert.equal(rejectsWrite("DELETE", "/api/orders", false), true);
  assert.equal(rejectsWrite("POST", "/api/orders", true), false);
  assert.equal(rejectsWrite("GET", "/api/orders", false), false);
  assert.equal(rejectsWrite("POST", "/api/products", false), false);
});

test("proxy: sends an anonymous visitor to sign-in with a 302", () => {
  const response = proxy(new NextRequest("http://localhost:3000/backoffice"));
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "http://localhost:3000/sign-in");
  const open = proxy(new NextRequest("http://localhost:3000/catalog"));
  assert.equal(open.headers.get("location"), null);
});

test("proxy: answers a keyless order write with the 3.7.9 error body", async () => {
  const request = new NextRequest("http://localhost:3000/api/orders", { method: "POST" });
  const response = proxy(request);
  assert.equal(response.status, 400);
  const body = (await response.json()) as { error: { code: string } };
  assert.equal(body.error.code, "missing_key");
});
