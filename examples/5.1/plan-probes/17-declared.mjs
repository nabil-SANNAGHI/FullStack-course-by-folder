// Probe 17: does express.json refuse by Content-Length before reading? And a middleware that never calls next.
import express from "express";
import net from "node:net";
import { once } from "node:events";
const app = express();
app.post("/json", express.json({ limit: 10 }), (req, res) => res.json({ ok: true }));
app.get("/hang", (req, res, next) => { /* forgets next() and res.end() */ });
const server = app.listen(0, "127.0.0.1", () => {}); server.requestTimeout = 400; server.connectionsCheckingInterval = 100; await once(server, "listening");
const port = server.address().port;
function raw(text, ms = 1500) { return new Promise((resolve) => { const t0 = performance.now(); const s = net.connect(port, "127.0.0.1", () => s.write(text)); let got = ""; s.on("data", (d) => got += d); s.on("close", () => resolve(`${got.split("\r\n")[0] || "(no response)"} after ${Math.round(performance.now() - t0) < 300 ? "<300" : ">=300"} ms`)); setTimeout(() => s.destroy(), ms); }); }
console.log("declared 1000 bytes, sends none:", await raw("POST /json HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 1000\r\n\r\n"));
console.log("GET /hang, requestTimeout 400 ms:", await raw("GET /hang HTTP/1.1\r\nHost: x\r\n\r\n", 3000));
server.close(); server.closeAllConnections();
