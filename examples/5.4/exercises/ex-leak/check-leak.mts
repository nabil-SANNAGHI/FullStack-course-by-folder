// file: examples/5.4/exercises/ex-leak/check-leak.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-leak.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./leak.mts");
const { Leaky, Mapped, Serialized, SchemaSignup, ClassSignup, LooseSignup, extraKey } =
  await load<Exercise>(import.meta.dirname, "leak.mjs");

const me = (base: string, path: string) => send(`${base}/${path}/me`);
const all = [Leaky, Mapped, Serialized, SchemaSignup, ClassSignup, LooseSignup];
const post = (base: string, path: string, body: string) =>
  send(`${base}/${path}/signup`, "POST", body);
const keysOf = async (base: string, path: string): Promise<string[]> => {
  const res = await post(base, path, '{"name":"Bo","role":"admin"}');
  const json = JSON.parse(res.text) as { created?: boolean; keys: string[] };
  return json.created === true ? json.keys : ["not created"];
};

await test("the given Leaky controller does leak (the check can see a leak)", () =>
  using(all, async (base) => (await me(base, "leaky")).text.includes("passwordHash")));
await test("Mapped answers exactly {id, name}", () =>
  using(all, async (base) =>
    (await me(base, "mapped")).text === '{"id":"u1","name":"Ana"}'));
await test("Serialized answers exactly {id, name}", () =>
  using(all, async (base) =>
    (await me(base, "serialized")).text === '{"id":"u1","name":"Ana"}'));
await test("a good body: both signups answer the same 201 body", () =>
  using(all, async (base) => {
    const a = await post(base, "schema", '{"name":"Bo"}');
    const b = await post(base, "class", '{"name":"Bo"}');
    return a.status === 201 && a.text === b.text && a.text.includes('"created":true');
  }));
await test("a bad body (empty name): both signups answer 400", () =>
  using(all, async (base) =>
    (await post(base, "schema", '{"name":""}')).status === 400
    && (await post(base, "class", '{"name":""}')).status === 400));
await test("names of 1 and 40 characters pass, 41 fails, in both signups", () =>
  using(all, async (base) => {
    for (const path of ["schema", "class"]) {
      for (const [n, status] of [[1, 201], [40, 201], [41, 400]] as const) {
        const body = JSON.stringify({ name: "x".repeat(n) });
        if ((await post(base, path, body)).status !== status) return false;
      }
    }
    return true;
  }));
await test("the prediction of the extra-key run matches the three signups", () =>
  using(all, async (base) => {
    const got = { schema: await keysOf(base, "schema"),
      whitelisted: await keysOf(base, "class"), loose: await keysOf(base, "loose") };
    return JSON.stringify(got) === JSON.stringify(extraKey);
  }));
finish(
  "no passwordHash two ways; the class twin answers alike; the extra key is predicted",
  "ex-leak: map by hand, serialize by schema, add the class twin, predict the keys",
);
