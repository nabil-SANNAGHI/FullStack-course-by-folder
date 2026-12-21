// file: examples/4.1/blocked-server.mts (/ping answers; /block holds the thread)
import { createServer } from "node:http";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

const server = createServer((req, res) => {
  if (req.url === "/block") {
    const end = performance.now() + 500;
    while (performance.now() < end) { /* hold the thread for 500 ms */ }
    res.end("blocked\n");
  } else {
    const worst = Math.round(h.max / 1e6);
    res.end(`pong, worst loop delay so far ${worst} ms\n`);
  }
});
server.listen(3602, "127.0.0.1");
