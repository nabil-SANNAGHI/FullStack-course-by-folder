// file: examples/5.6/exercises/ex-principal/check-principal.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-principal.
import { APP_GUARD } from "@nestjs/core";
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./principal.mts");
const { Gate, Me, Who } = await load<Exercise>(import.meta.dirname, "principal.mjs");

const providers = [Who, { provide: APP_GUARD, useClass: Gate }];
const as = (token: string | undefined) => (base: string) =>
  send(`${base}/me`, "GET", undefined,
    token === undefined ? {} : { authorization: `Bearer ${token}` });

await test("a known token reaches the handler with its tenant", async () =>
  using([Me], async (base) => {
    const res = await as("tok-ana")(base);
    return res.status === 200 && res.text === '{"tenant":"t-acme"}';
  }, providers));
await test("the second tenant sees its own value, not the first", async () =>
  using([Me], async (base) => {
    const first = await as("tok-ana")(base);
    const second = await as("tok-gus")(base);
    return first.text === '{"tenant":"t-acme"}'
      && second.text === '{"tenant":"t-globex"}';
  }, providers));
await test("40 concurrent requests of two tenants never mix", async () =>
  using([Me], async (base) => {
    const tokens = Array.from({ length: 40 }, (_, i) => (i % 2 ? "tok-gus" : "tok-ana"));
    const texts = await Promise.all(tokens.map(async (t) => (await as(t)(base)).text));
    return texts.every((text, i) =>
      text === (i % 2 ? '{"tenant":"t-globex"}' : '{"tenant":"t-acme"}'));
  }, providers));
await test("a request with no token is refused by the guard (401)", async () =>
  using([Me], async (base) => (await as(undefined)(base)).status === 401, providers));
await test("with no principal the provider throws (500), never a default", async () =>
  using([Me], async (base) => (await send(`${base}/me`)).status === 500, [Who]));
finish(
  "the request-scoped provider reads the principal when asked, per request",
  "ex-principal: keep the request and read the principal inside tenantId()",
);
