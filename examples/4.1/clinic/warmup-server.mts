// file: examples/4.1/clinic/warmup-server.mts
// usage: node warmup-server.mts <tick|immediate> <port>
import { createServer } from "node:http";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const mode = process.argv[2] === "immediate" ? "immediate" : "tick";
const port = Number(process.argv[3] ?? "3603");
const histogram = monitorEventLoopDelay({ resolution: 10 });
histogram.enable();

let elu = Number.NaN;

// "Wait until the cache is warm" by polling on every turn, for 600 ms.
function waitForWarmCache(done: () => void): void {
  const before = performance.eventLoopUtilization();
  const deadline = performance.now() + 600;
  const poll = (): void => {
    if (performance.now() < deadline) {
      if (mode === "tick") process.nextTick(poll); // broken: never yields
      else setImmediate(poll); // fix: one loop iteration per poll
      return;
    }
    elu = performance.eventLoopUtilization(before).utilization;
    done();
  };
  poll();
}

createServer((req, res) => {
  if (req.url === "/warmup") waitForWarmCache(() => res.end("warm\n"));
  else if (req.url === "/stats") {
    // read the histogram now: its sample for the stall lands after the stall
    res.end(`max delay ${Math.round(histogram.max / 1e6)} ms, elu ${elu.toFixed(2)}\n`);
  }
  else res.end("pong\n");
}).listen(port, "127.0.0.1");
