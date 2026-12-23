// file: examples/4.8/exercises/ex-url/check-url.mjs
// Usage (repository root): node examples/4.8/exercises/ex-url/check-url.mjs
// Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-url).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-url` : here;
const { redactUrl, REDACTED } = await import(pathToFileURL(`${dir}/url.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const attempt = (fn) => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};
const parsed = (text) => attempt(() => new URL(redactUrl(text)));
const names = (url) => [...url.searchParams.keys()].join(",");

const a =
  "https://bob:hunter2@api.acme.test:8443/v1/orders?id=7&token=s3cret&x=a%20b#top";
const out = redactUrl(a);
const u = parsed(a);
test("the password and the user name are gone",
  u !== undefined && u.username === "" && u.password === ""
    && !out.includes("hunter2") && !out.includes("bob"));
test("a secret value is replaced, its name kept",
  u?.searchParams.get("token") === REDACTED && !out.includes("s3cret"));
test("scheme, host, port, path and fragment are kept",
  u?.protocol === "https:" && u.host === "api.acme.test:8443"
    && u.pathname === "/v1/orders" && u.hash === "#top");
test("other parameters keep their values and their order",
  u !== undefined && names(u) === "id,token,x" && u.searchParams.get("id") === "7"
    && u.searchParams.get("x") === "a b");

const b = parsed("http://h.test/p?Api_Key=k1&API-KEY=k2&Authorization=Bearer+z&n=1");
test("a name is matched without regard to case, with _ or -",
  b !== undefined && b.searchParams.get("Api_Key") === REDACTED
    && b.searchParams.get("API-KEY") === REDACTED
    && b.searchParams.get("Authorization") === REDACTED
    && b.searchParams.get("n") === "1");

const c = redactUrl(
  "http://h.test/p?token=a1&token=b2&password=c3&session_token=d4&ok=1");
test("a repeated or longer name is redacted each time",
  !/a1|b2|c3|d4/.test(c) && parsed(c)?.searchParams.get("ok") === "1");

test("a name that is only like a secret in its value is kept",
  parsed("http://h.test/?note=token&q=password")?.searchParams.get("q") === "password");
const d = redactUrl("http://carol@h.test/");
test("a user name without a password is removed", !d.includes("carol"));
const e = redactUrl("http://h.test/path/only");
test("a URL with nothing to hide is unchanged in meaning",
  parsed(e)?.pathname === "/path/only" && parsed(e)?.search === "");

const bad = attempt(() => redactUrl("not a url with token=abc"));
test("text that is not a URL gives \"[invalid url]\" and does not throw",
  bad === "[invalid url]");

if (ok) console.log("PASS: credentials removed, secret values replaced, the rest kept");
else {
  console.log("FAIL: clear username and password; redact each secret-named parameter");
  process.exitCode = 1;
}
