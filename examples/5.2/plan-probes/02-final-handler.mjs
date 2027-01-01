// Probe 02: the default final handler (finalhandler 2.1.1) for several thrown values,
// and an error thrown by a custom error handler. NODE_ENV comes from the caller.
import express from "express";
import http from "node:http";
const app = express();
const bodies = new Map();
const mk = (name, make) => app.get(`/${name}`, () => { throw make(); });
mk("plain", () => new Error("secret detail"));
mk("status404", () => Object.assign(new Error("nope"), { status: 404 }));
mk("status418-expose-false", () => Object.assign(new Error("tea"), { status: 418, expose: false }));
mk("statusCode503", () => Object.assign(new Error("later"), { statusCode: 503 }));
mk("status200", () => Object.assign(new Error("weird"), { status: 200 }));
mk("string", () => "a string");
mk("null", () => null);
app.get("/inside", (_q, _r, next) => next(new Error("first")));
app.use("/inside", (_err, _req, _res, _next) => { throw new Error("handler itself threw"); });
const s = http.createServer(app).listen(0, async () => {
  const port = s.address().port;
  console.log(`NODE_ENV=${process.env.NODE_ENV ?? "(unset)"} app.get("env")=${app.get("env")}`);
  for (const p of ["plain","status404","status418-expose-false","statusCode503","status200","string","null","inside"]) {
    const r = await fetch(`http://127.0.0.1:${port}/${p}`);
    const t = await r.text();
    const pre = /<pre>([\s\S]*?)<\/pre>/.exec(t)?.[1] ?? "";
    console.log(`${p}: ${r.status} ${r.headers.get("content-type")} pre="${pre.replace(/<br>/g, "|").replace(/&nbsp;/g, " ").slice(0, 40)}" csp=${r.headers.get("content-security-policy") !== null} xcto=${r.headers.get("x-content-type-options")}`);
  }
  s.close();
});
