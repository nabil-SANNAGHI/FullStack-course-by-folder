// file: examples/3.4/mock-api.mjs
import { createServer } from "node:http";

let counter = 0;

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const ms = Number(url.searchParams.get("ms") ?? 0);
  counter += 1;
  const payload = { counter, at: new Date().toISOString() };
  if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(payload));
}).listen(3130, () => {
  process.stdout.write("mock api on 3130\n");
});
