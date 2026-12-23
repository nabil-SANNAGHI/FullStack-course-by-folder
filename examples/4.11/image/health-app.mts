// file: examples/4.11/image/health-app.mts
// /livez answers 200, then 503 after FAIL_AFTER_MS. SIGTERM: closes and exits 0,
// unless NO_HANDLER is set.
import http from "node:http";

const failAfter = Number(process.env.FAIL_AFTER_MS ?? "4000");
const started = Date.now();
const server = http.createServer((req, res) => {
  const ok = req.url === "/livez" && Date.now() - started < failAfter;
  res.writeHead(ok ? 200 : 503).end(ok ? "ok" : "failing");
});
server.listen(3000, "0.0.0.0", () => console.log("listening 3000"));
if (!process.env.NO_HANDLER) {
  process.on("SIGTERM", () => server.close(() => process.exit(0)));
}
