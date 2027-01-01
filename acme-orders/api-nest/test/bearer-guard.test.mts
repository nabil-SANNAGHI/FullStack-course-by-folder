// file: acme-orders/api-nest/test/bearer-guard.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller, Get } from "@nestjs/common";
import { Public, Roles } from "../src/auth/metadata.mts";
import { Principal } from "../src/auth/principal.decorator.mts";
import type { Session } from "../src/auth/stub-session.mts";
import { bearer, shopper, startPipeline } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };

// The mark sits on the class: a guard that reads only the handler would refuse it.
@Public()
@Controller("open")
class Open {
  @Get()
  hello(): string {
    return "hello";
  }
}

// Staff on the class; the method `mine` says shopper, and the method wins.
@Roles(["staff"])
@Controller("desk")
class Desk {
  @Get()
  list(): string {
    return "desk";
  }

  @Roles(["shopper"])
  @Get("mine")
  mine(): string {
    return "mine";
  }

  @Roles(["staff", "shopper"])
  @Get("who")
  who(@Principal() session: Session | undefined): Session | undefined {
    return session;
  }
}

test("a @Public() class opens its routes; any other route needs a token", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Open, Desk]);
    assert.equal((await fetch(`${base}/open`)).status, 200);
    assert.equal((await fetch(`${base}/desk`)).status, 401);
  });

test("no header, another scheme and an unknown token are one 401", limit, async (t) => {
  const { base } = await startPipeline(t, [Desk]);
  const unknown = { authorization: "Bearer nope" };
  const noScheme = { authorization: "tok-ana" };
  const basic = { authorization: "Basic tok-ana" };
  const colon = { authorization: "Basic: tok-ana" }; // as long as "Bearer "
  for (const headers of [{}, basic, colon, noScheme, unknown]) {
    const res = await fetch(`${base}/desk`, { headers });
    assert.equal(res.status, 401, JSON.stringify(headers));
    assert.deepEqual(await res.json(),
      { error: { code: "UNAUTHENTICATED", message: "Unauthorized" } });
  }
});

test("a shopper on a staff route is 403; the method's roles win", limit, async (t) => {
  const { base } = await startPipeline(t, [Desk]);
  const refused = await fetch(`${base}/desk`, { headers: shopper });
  assert.equal(refused.status, 403);
  assert.deepEqual(await refused.json(),
    { error: { code: "FORBIDDEN", message: "Forbidden" } });
  assert.equal((await fetch(`${base}/desk`, { headers: bearer })).status, 200);
  assert.equal((await fetch(`${base}/desk/mine`, { headers: shopper })).status, 200);
  assert.equal((await fetch(`${base}/desk/mine`, { headers: bearer })).status, 403);
});

test("the guard puts the session on the request; @Principal() reads it", limit,
  async (t) => {
    const { base } = await startPipeline(t, [Desk]);
    for (const [headers, role] of [[bearer, "staff"], [shopper, "shopper"]] as const) {
      const res = await fetch(`${base}/desk/who`, { headers });
      assert.deepEqual(await res.json(), { tenantId: "t-acme", role });
    }
  });
