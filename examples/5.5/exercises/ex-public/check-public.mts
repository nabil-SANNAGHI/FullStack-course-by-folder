// file: examples/5.5/exercises/ex-public/check-public.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-public.
import { APP_GUARD } from "@nestjs/core";
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./public.mts");
const { Gate, Shut, Open, Mixed } =
  await load<Exercise>(import.meta.dirname, "public.mjs");

const all = [Shut, Open, Mixed];
const guard = [{ provide: APP_GUARD, useClass: Gate }];
const get = (path: string, auth?: string) => using(all, async (base) => {
  const res = await send(`${base}${path}`, "GET", undefined,
    auth === undefined ? {} : { authorization: auth });
  return `${res.status} ${res.text}`;
}, guard);
const refused = '401 {"error":{"code":"UNAUTHENTICATED"}}';

await test("an unmarked route without a token answers 401 UNAUTHENTICATED", async () =>
  (await get("/shut")) === refused);
await test("a known Bearer token opens an unmarked route", async () =>
  (await get("/shut", "Bearer tok-bo")) === '200 {"shut":true}');
await test("an unknown token, or one without `Bearer `, answers 401", async () =>
  (await get("/shut", "Bearer nope")) === refused
    && (await get("/shut", "tok-ana")) === refused
    && (await get("/shut", "Bearer-tok-ana")) === refused);
await test("@Public() on the class opens its routes without a token", async () =>
  (await get("/open")) === '200 {"open":true}');
await test("a method marked false overrides a public class", async () =>
  (await get("/open/closed")) === refused
    && (await get("/open/closed", "Bearer tok-ana")) === '200 {"closed":true}');
await test("@Public() on a method opens only that method", async () =>
  (await get("/mixed/free")) === '200 {"free":true}'
    && (await get("/mixed/held")) === refused
    && (await get("/mixed/held", "Bearer tok-bo")) === '200 {"held":true}');
finish(
  "the guard fails closed; the method mark wins over the class mark",
  "ex-public: fail closed with getAllAndOverride and a Bearer token",
);
