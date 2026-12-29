import express from "express"; import { once } from "node:events";
const app = express(); app.get("/boom", () => { throw new Error("secret detail"); });
const s = app.listen(0, "127.0.0.1"); await once(s, "listening");
const r = await fetch(`http://127.0.0.1:${s.address().port}/boom`); console.log(process.env.NODE_ENV ?? "(unset)", "env setting:", app.get("env"), r.status, (await r.text()).replace(/\s+/g, " ").slice(0, 160)); s.close();
